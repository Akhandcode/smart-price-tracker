const db = require('../config/db');
const logger = require('../utils/logger');

async function getPublicProduct(req, res) {
  try {
    const productId = parseInt(req.params.id, 10);
    const product = await db.orm.public.Product.where({ id: productId }).first();

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    // Return sanitized fields only — omitting targetPrice and internal user data
    const sanitizedProduct = {
      id: product.id,
      title: product.title,
      site: product.site,
      currency: product.currency,
      url: product.url,
      status: product.status,
      lastCheckedAt: product.lastCheckedAt,
    };

    res.json(sanitizedProduct);
  } catch (error) {
    logger.error({ err: error, productId: req.params.id }, 'Failed to fetch public product');
    res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = { getPublicProduct };