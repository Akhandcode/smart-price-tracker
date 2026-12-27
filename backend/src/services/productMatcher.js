const db = require('../config/db');
const logger = require('../utils/logger');
const { diceCoefficient, tokenContainmentCoefficient } = require('../utils/similarity');
const { normalizeTitle } = require('../utils/normalizeTitle');

const MATCH_THRESHOLD = 0.60;
const TOKEN_MATCH_THRESHOLD = 0.75;

async function matchProductAcrossPlatforms(productId) {
  const sourceProduct = await db.orm.public.Product.where({ id: productId }).first();
  if (!sourceProduct || !sourceProduct.title) return [];

  const normalizedSource = normalizeTitle(sourceProduct.title);
  const candidates = await db.orm.public.Product.all();
  const matches = [];

  for (const candidate of candidates) {
    // Skip self, skip same storefront, skip empty titles
    if (candidate.id === sourceProduct.id || candidate.site === sourceProduct.site || !candidate.title) {
      continue;
    }

    const normalizedCandidate = normalizeTitle(candidate.title);
    const diceScore = diceCoefficient(normalizedSource, normalizedCandidate);
    const tokenScore = tokenContainmentCoefficient(normalizedSource, normalizedCandidate);
    if (diceScore < MATCH_THRESHOLD && tokenScore < TOKEN_MATCH_THRESHOLD) continue;
    const score = Math.max(diceScore, tokenScore);

      const existing = await db.orm.public.ProductMatch.where({
        productId: sourceProduct.id,
        matchedProductId: candidate.id,
      }).first();

      if (existing) {
        matches.push({
          matchedProductId: candidate.id,
          confidenceScore: existing.confidenceScore,
        });
        continue;
      }

      await db.orm.public.ProductMatch.create({
        productId: sourceProduct.id,
        matchedProductId: candidate.id,
        confidenceScore: score,
      });

      // Write reciprocal record
      await db.orm.public.ProductMatch.create({
        productId: candidate.id,
        matchedProductId: sourceProduct.id,
        confidenceScore: score,
      });

      matches.push({ matchedProductId: candidate.id, confidenceScore: score });
  }

  logger.info({ productId, matchCount: matches.length }, "Ditto cross-platform matching complete");
  return matches;
}

module.exports = { matchProductAcrossPlatforms };