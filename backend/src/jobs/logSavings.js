const { logSavingsRecord } = require('../services/savingsReport');
// If you track initial tracking price, you'd fetch it here. For now, we compute drop delta.
async function handleSavingsLogJob(job) {
  const { userId, productId, initialPrice, currentPrice } = job.data;

  // Calculate savings (Initial/Baseline price minus current drop price)
  const baseline = initialPrice || currentPrice; 
  const savingsAmount = Math.max(0, baseline - currentPrice);

  if (savingsAmount > 0) {
    await logSavingsRecord({
      userId,
      productId,
      priceWhenTracked: baseline,
      priceAtAlert: currentPrice,
      savingsAmount
    });
  }
}

module.exports = { handleSavingsLogJob };