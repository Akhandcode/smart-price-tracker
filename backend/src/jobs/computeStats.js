const db = require('../config/db');
const PriceIntelligenceService = require('../services/priceIntelligence');
const logger = require('../utils/logger'); // Using your Pino logger!

/**
 * Worker that computes intelligence stats whenever a price updates
 */
async function computeProductStats(job) {
    const { productId } = job.data;

    try {
        // 1. Fetch only valid (non-quarantined) snapshots for stats
        const snapshots = await db.orm.public.PriceSnapshot
            .where({ productId, isSuspect: false })
            .orderBy([(snapshot) => snapshot.scrapedAt.asc()])
            .all();

        if (snapshots.length === 0) return;

        // Count quarantined readings caught for this product
        const suspectSnapshots = await db.orm.public.PriceSnapshot
            .where({ productId, isSuspect: true })
            .all();

        // 2. Crunch the numbers through our math service
        const stats = PriceIntelligenceService.calculateStats(snapshots);
        if (!stats) return;

        // 3. Update existing stats or create them for the first calculation
        const statsData = {
            avg30d: stats.avg30d,
            stdDev30d: stats.stdDev30d,
            lowestEver: stats.lowestEver,
            highestEver: stats.highestEver,
            volatilityScore: stats.volatilityScore,
            label: stats.label,
            suspectReadingsCount: suspectSnapshots.length,
        };
        const existingStats = await db.orm.public.ProductStats.where({ productId }).first();

        if (existingStats) {
            await db.orm.public.ProductStats.where({ productId }).update({
                ...statsData,
                computedAt: new Date().toISOString(),
            });
        } else {
            await db.orm.public.ProductStats.create({ productId, ...statsData });
        }

        logger.info(
            { productId, label: stats.label, avg: stats.avg30d, suspectReadingsCount: suspectSnapshots.length },
            '🧠 Intelligence stats computed and saved'
        );
    } catch (error) {
        logger.error({ err: error, productId }, '❌ Failed to compute product stats');
        throw error;
    }
}

module.exports = computeProductStats;