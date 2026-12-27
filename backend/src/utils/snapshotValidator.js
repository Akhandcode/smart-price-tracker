const DEFAULT_JUMP_THRESHOLD = 0.4; // 40% single-step jump/drop
const DEFAULT_MAD_Z_THRESHOLD = 3.5;

function median(values) {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

/**
 * Validates an incoming scraped price against recent valid (non-suspect) prices.
 * @param {number} incomingPrice
 * @param {number[]} recentValidPrices - Ordered oldest -> newest (last 10-20 valid snapshots)
 * @param {{ jumpThreshold?: number, madZThreshold?: number }} options
 */
function validateSnapshotPrice(
  incomingPrice,
  recentValidPrices = [],
  options = {}
) {
  const price = Number(incomingPrice);
  if (!Number.isFinite(price) || price <= 0) {
    return { isSuspect: true, reason: 'Invalid non-positive price reading' };
  }

  // Not enough history yet to judge outliers
  if (!Array.isArray(recentValidPrices) || recentValidPrices.length === 0) {
    return { isSuspect: false, reason: null };
  }

  const jumpThreshold = options.jumpThreshold ?? DEFAULT_JUMP_THRESHOLD;
  const madZThreshold = options.madZThreshold ?? DEFAULT_MAD_Z_THRESHOLD;

  const lastPrice = Number(recentValidPrices[recentValidPrices.length - 1]);
  if (Number.isFinite(lastPrice) && lastPrice > 0) {
    const pctChange = Math.abs(price - lastPrice) / lastPrice;
    if (pctChange > jumpThreshold) {
      return {
        isSuspect: true,
        reason: `Single-step change of ${(pctChange * 100).toFixed(1)}% from last valid price (${lastPrice})`,
      };
    }
  }

  // MAD check requires at least 3 historical points
  if (recentValidPrices.length >= 3) {
    const med = median(recentValidPrices);
    const deviations = recentValidPrices.map((p) => Math.abs(p - med));
    const mad = median(deviations);
    const scaledMad = 1.4826 * mad;

    if (scaledMad > 0) {
      const robustZ = Math.abs(price - med) / scaledMad;
      if (robustZ > madZThreshold) {
        return {
          isSuspect: true,
          reason: `MAD z-score ${robustZ.toFixed(2)} exceeded threshold ${madZThreshold} (median: ${med})`,
        };
      }
    }
  }

  return { isSuspect: false, reason: null };
}

module.exports = { validateSnapshotPrice };