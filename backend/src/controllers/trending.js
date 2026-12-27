const db = require("../config/db");

async function getTrendingFeed(req, res) {
  try {
    const limit = parseInt(req.query.limit, 10) || 20;

    const cachedItems = await db.orm.public.TrendingCache.all();
    cachedItems.sort((a, b) => b.dropPercent7d - a.dropPercent7d);
    const topItems = cachedItems.slice(0, limit);

    const results = [];
    for (const item of topItems) {
      const productItem = await db.orm.public.Product.where({ id: item.productId }).first();
      // Only push if the product actually exists and has a title/url
      if (productItem && productItem.url) {
        results.push({
          id: item.id,
          productId: item.productId,
          dropPercent7d: item.dropPercent7d,
          computedAt: item.computedAt,
          product: productItem,
        });
      }
    }

    // Fallback: If TrendingCache has no valid items yet, show active products from the Product table!
    if (results.length === 0) {
      const allProducts = await db.orm.public.Product.all();
      const validProducts = allProducts
        .filter((p) => p && p.url)
        .slice(0, limit);

      for (const prod of validProducts) {
        results.push({
          id: prod.id,
          productId: prod.id,
          dropPercent7d: 0,
          computedAt: prod.updatedAt || prod.createdAt,
          product: prod,
        });
      }
    }

    res.status(200).json(results);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = { getTrendingFeed };
