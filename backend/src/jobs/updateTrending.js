const db = require('../config/db');
const logger = require('../utils/logger');

async function handleUpdateTrendingJob() {
  try {
    logger.info("Starting Global Trending calculation...");
    
    // Must be PascalCase!
    const products = await db.orm.public.Product.all();
    const trendingData = [];
    
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    for (const product of products) {
      // Must be PascalCase! (Check your schema, it might be PriceSnapshot or Snapshot)
      const snapshots = await db.orm.public.PriceSnapshot.where({ productId: product.id }).all();
      if (snapshots.length < 2) continue;

      snapshots.sort((a, b) => new Date(a.scrapedAt) - new Date(b.scrapedAt));
      const currentPrice = snapshots[snapshots.length - 1].price;
      
      const oldSnapshots = snapshots.filter(s => new Date(s.scrapedAt) <= sevenDaysAgo);
      const baselinePrice = oldSnapshots.length > 0 
        ? oldSnapshots[oldSnapshots.length - 1].price 
        : snapshots[0].price;

      if (baselinePrice > currentPrice) {
        const dropPercent = ((baselinePrice - currentPrice) / baselinePrice) * 100;
        if (dropPercent > 0) {
          trendingData.push({
            productId: product.id,
            dropPercent7d: parseFloat(dropPercent.toFixed(2))
          });
        }
      }
    }

    trendingData.sort((a, b) => b.dropPercent7d - a.dropPercent7d);
    const topTrending = trendingData.slice(0, 50);

    // Must be PascalCase!
    const oldCache = await db.orm.public.TrendingCache.all();
    for (const item of oldCache) {
      await db.orm.public.TrendingCache.where({ id: item.id }).delete();
    }

    for (const item of topTrending) {
      await db.orm.public.TrendingCache.create({
        productId: item.productId,
        dropPercent7d: item.dropPercent7d
      });
    }

    logger.info(`Trending feed updated with ${topTrending.length} products.`);
  } catch (error) {
    logger.error({ err: error.message }, "Failed to update trending feed");
  }
}

module.exports = { handleUpdateTrendingJob };