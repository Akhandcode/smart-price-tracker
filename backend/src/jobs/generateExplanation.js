const db = require('../config/db');
const logger = require('../utils/logger');
const {
  buildInputHash,
  generateGroundedExplanation,
} = require('../services/explanationService');

async function handleGenerateExplanationJob(job) {
  const { productId } = job.data;

  try {
    const product = await db.orm.public.Product
      .where({ id: productId })
      .select('id', 'lastPrice')
      .first();

    const stats = await db.orm.public.ProductStats
      .where({ productId })
      .first();

    if (!product || !stats || product.lastPrice == null) {
      return;
    }

    const validSnapshots = await db.orm.public.PriceSnapshot
      .where({ productId, isSuspect: false })
      .all();

    // Minimal verified input JSON (numbers + label only)
    const input = {
      currentPrice: Number(product.lastPrice),
      label: stats.label,
      avg30d: Number(stats.avg30d),
      stdDev30d: Number(stats.stdDev30d),
      lowestEver: Number(stats.lowestEver),
      highestEver: Number(stats.highestEver),
      snapshotCount: validSnapshots.length,
      suspectReadingsCount: stats.suspectReadingsCount || 0,
    };

    const nextHash = buildInputHash(input);

    // Cost control: skip regeneration if nothing changed
    if (stats.explanationHash === nextHash && stats.explanationHeadline) {
      logger.info({ productId }, 'Explanation cache hit; skipping regeneration');
      return;
    }

    const result = await generateGroundedExplanation(input);

    await db.orm.public.ProductStats.where({ productId }).update({
      explanationHeadline: result.headline,
      explanationReason: result.reason,
      explanationConfidence: result.confidence,
      explanationHash: result.hash,
    });

    logger.info(
      { productId, source: result.source, confidence: result.confidence },
      'Grounded explanation saved to ProductStats'
    );
  } catch (error) {
    logger.error(
      { err: error.message, productId },
      'Failed to generate product explanation'
    );
    throw error;
  }
}

module.exports = { handleGenerateExplanationJob };