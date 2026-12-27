class PriceIntelligenceService {
    /**
     * Calculates statistics and Buy/Wait signals for a product
     * @param {Array} snapshots - Array of snapshot objects { price, scrapedAt }
     * @returns {Object} - The computed stats matching our new Prisma schema
     */
    static calculateStats(snapshots) {
        if (!snapshots || snapshots.length === 0) return null;

        // Sort chronologically just in case
        const sorted = [...snapshots].sort((a, b) => new Date(a.scrapedAt) - new Date(b.scrapedAt));
        const prices = sorted.map(s => s.price);
        
        // 1. All-time boundaries
        const lowestEver = Math.min(...prices);
        const highestEver = Math.max(...prices);

        // 2. Isolate last 30 days for recent trends
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        
        const recentPrices = sorted
            .filter(s => new Date(s.scrapedAt) >= thirtyDaysAgo)
            .map(s => s.price);

        let avg30d = null;
        let stdDev30d = null;
        let volatilityScore = null;
        let label = 'WAIT'; // Default label

        if (recentPrices.length > 0) {
            // Calculate 30-Day Average
            const sum = recentPrices.reduce((a, b) => a + b, 0);
            avg30d = parseFloat((sum / recentPrices.length).toFixed(2));

            // Calculate 30-Day Standard Deviation
            const variance = recentPrices.reduce((a, b) => a + Math.pow(b - avg30d, 2), 0) / recentPrices.length;
            stdDev30d = parseFloat(Math.sqrt(variance).toFixed(2));

            // Volatility Score (Standard deviation as a percentage of the average)
            volatilityScore = avg30d > 0 ? parseFloat(((stdDev30d / avg30d) * 100).toFixed(2)) : 0;

            // 3. Generate the Buy/Wait Label based on the latest price
            const currentPrice = prices[prices.length - 1]; 
            
            // Math Logic for Signals:
            // - Require at least 2 snapshots and non-zero variance before emitting directional signals
            // - If the price dropped below average by more than a full standard deviation = STRONG_BUY
            // - If it's below average but inside normal variance = BUY
            // - If it's stagnant or average = HOLD
            // - If it's above average = WAIT
            if (recentPrices.length < 2 || stdDev30d === 0) {
                label = 'HOLD';
            } else if (currentPrice <= (avg30d - stdDev30d)) {
                label = 'STRONG_BUY';
            } else if (currentPrice < avg30d) {
                label = 'BUY';
            } else if (currentPrice === avg30d || (currentPrice <= avg30d + (stdDev30d * 0.5))) {
                label = 'HOLD';
            } else {
                label = 'WAIT';
            }
        }

        return {
            avg30d,
            stdDev30d,
            lowestEver,
            highestEver,
            volatilityScore,
            label
        };
    }
}

module.exports = PriceIntelligenceService;