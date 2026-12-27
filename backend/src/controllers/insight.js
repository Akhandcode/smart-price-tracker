const db = require('../config/db');
const logger = require('../utils/logger');
const { buildFallbackExplanation } = require('../services/explanationService');

async function getProductInsight(req, res) {
  try {
    const productId = parseInt(req.params.id, 10);

    if (isNaN(productId)) {
      return res.status(400).json({ error: 'Invalid product ID format' });
    }

    const product = await db.orm.public.Product.where({ id: productId }).first();
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const stats = await db.orm.public.ProductStats.where({ productId }).first();
    if (!stats) {
      return res.status(404).json({
        error:
          'Insights not yet computed for this product. Check back after the first price update!',
      });
    }

    // Only use valid (non-quarantined) snapshots
    const snapshots = await db.orm.public.PriceSnapshot
      .where({ productId, isSuspect: false })
      .orderBy([(snapshot) => snapshot.scrapedAt.asc()])
      .all();

    const latestSnapshot = snapshots[snapshots.length - 1] || null;
    const firstTrackedAt = snapshots[0]?.scrapedAt || null;
    const distinctPrices = new Set(snapshots.map((s) => s.price)).size;
    const insufficientData = snapshots.length < 2 || distinctPrices < 2;

    let lowestAt = null;
    let highestAt = null;
    for (const snap of snapshots) {
      if (stats.lowestEver != null && snap.price === stats.lowestEver && !lowestAt) {
        lowestAt = snap.scrapedAt;
      }
      if (stats.highestEver != null && snap.price === stats.highestEver && !highestAt) {
        highestAt = snap.scrapedAt;
      }
    }



    const currentPrice = latestSnapshot?.price ?? product.lastPrice ?? null;

    const explanation = stats.explanationHeadline
      ? {
          headline: stats.explanationHeadline,
          reason: stats.explanationReason,
          confidence: stats.explanationConfidence || 'medium',
        }
      : currentPrice != null
        ? buildFallbackExplanation({
            currentPrice: Number(currentPrice),
            label: stats.label || 'HOLD',
            avg30d: Number(stats.avg30d),
            lowestEver: Number(stats.lowestEver),
            highestEver: Number(stats.highestEver),
            snapshotCount: snapshots.length,
          })
        : null;
    

    return res.json({
      productId: product.id,
      url: product.url,
      currentPrice: latestSnapshot?.price ?? product.lastPrice ?? null,
      explanation,
      insights: {
        ...stats,
        volatility:
          stats.volatilityScore != null ? `${stats.volatilityScore}%` : '0%',
        snapshotCount: snapshots.length,
        distinctPrices,
        firstTrackedAt,
        lowestAt,
        highestAt,
        insufficientData,
        suspectReadingsCount: stats.suspectReadingsCount || 0,
      },
    });
  } catch (error) {
    logger.error(
      { err: error, productId: req.params.id },
      'Failed to fetch product insights'
    );
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { getProductInsight };