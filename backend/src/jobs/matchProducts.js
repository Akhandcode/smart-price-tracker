const logger = require('../utils/logger');
const db = require('../config/db');
const { matchProductAcrossPlatforms } = require('../services/productMatcher');

async function handleMatchProductsJob(job) {
  const { productId } = job.data;
  if (!productId) return;

  try {
    logger.info({ productId }, "Processing cross-platform matching job");
    
    // SAFETY CHECK: Does the product have a title yet?
    const sourceProduct = await db.orm.public.Product.where({ id: productId }).first();
    if (!sourceProduct || !sourceProduct.title) {
      logger.warn({ productId }, "Title missing (scraper hasn't finished). Forcing retry...");
      throw new Error("Title not yet scraped"); // This tells pg-boss to retry later
    }

    await matchProductAcrossPlatforms(productId);
  } catch (error) {
    logger.error({ err: error.message, productId }, "Failed to execute Ditto matcher");
    throw error; // Let pg-boss handle the retry backoff
  }
}

module.exports = { handleMatchProductsJob };