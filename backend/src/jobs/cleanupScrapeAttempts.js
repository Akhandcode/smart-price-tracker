const db = require('../config/db');
const logger = require('../utils/logger');

const CLEANUP_QUEUE = 'cleanup-scrape-attempts';

async function handleCleanupScrapeAttempts() {
  const cutoff = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  try {
    const result = await db.pool.query(
      `DELETE FROM "scrape_attempts" WHERE "createdAt" < $1`,
      [cutoff]
    );
    logger.info(
      { deletedCount: result.rowCount, cutoff },
      'Cleaned up old ScrapeAttempt rows'
    );
  } catch (err) {
    logger.error({ err: err.message }, 'Failed to clean up ScrapeAttempt rows');
    throw err;
  }
}

module.exports = { CLEANUP_QUEUE, handleCleanupScrapeAttempts };