const db=require("../config/db")
const logger=require("../utils/logger")
async function getJobStats(req, res) {
  try {
    // Dummy data to prove the route works
    const stats = {
      activeJobs: 12,
      completedJobs: 450,
      failedJobs: 3,
      status: 'healthy'
    };
    
    res.json(stats);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch job stats' });
  }
}

async function getScraperHealth(req, res) {
  const rawDays = Number(req.query.days);
  const days = Number.isInteger(rawDays) && rawDays >= 1 && rawDays <= 90 ? rawDays : 7;

  try {
    const { rows } = await db.pool.query(
      `SELECT
         "site",
         "outcome",
         COUNT(*)::int AS count,
         ROUND(AVG("durationMs"))::int AS "avgDurationMs"
       FROM "scrape_attempts"
       WHERE "createdAt" >= NOW() - ($1::int * INTERVAL '1 day')
       GROUP BY "site", "outcome"
       ORDER BY "site", count DESC`,
      [days]
    );

    const bySite = {};
    let totalAttempts = 0;
    let totalSuccess = 0;
    const overallOutcomes = {};

    for (const row of rows) {
      const { site, outcome, count, avgDurationMs } = row;

      if (!bySite[site]) {
        bySite[site] = {
          total: 0,
          success: 0,
          successRate: 0,
          weightedDurationSum: 0,
          outcomes: {},
        };
      }

      bySite[site].total += count;
      bySite[site].outcomes[outcome] = count;
      bySite[site].weightedDurationSum += Number(avgDurationMs || 0) * count;

      if (outcome === 'SUCCESS') {
        bySite[site].success += count;
        totalSuccess += count;
      }

      totalAttempts += count;
      overallOutcomes[outcome] = (overallOutcomes[outcome] || 0) + count;
    }

    // Finalize rates and averages
    for (const site of Object.keys(bySite)) {
      const entry = bySite[site];
      entry.successRate = entry.total > 0
        ? Number(((entry.success / entry.total) * 100).toFixed(2))
        : 0;
      entry.avgDurationMs = entry.total > 0
        ? Math.round(entry.weightedDurationSum / entry.total)
        : 0;
      delete entry.weightedDurationSum;
    }

    return res.json({
      windowDays: days,
      overall: {
        total: totalAttempts,
        success: totalSuccess,
        successRate: totalAttempts > 0
          ? Number(((totalSuccess / totalAttempts) * 100).toFixed(2))
          : 0,
        outcomes: overallOutcomes,
      },
      bySite,
    });
  } catch (err) {
    logger.error({ err: err.message }, 'Failed to fetch scraper health stats');
    return res.status(500).json({ error: 'Failed to load scraper health metrics' });
  }
}

module.exports = { getJobStats , getScraperHealth};