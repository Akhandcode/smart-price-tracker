const db = require('../config/db');

async function getUserSavingsReport(userId) {
  try {
    const logs = await db.orm.public.SavingsLog.where({ userId }).all();

    let totalSavings = 0;
    const productBreakdown = logs.map(log => {
      totalSavings += log.savingsAmount;
      return {
        productId: log.productId,
        priceWhenTracked: log.priceWhenTracked,
        priceAtAlert: log.priceAtAlert,
        savingsAmount: log.savingsAmount,
        date: log.createdAt
      };
    });

    return {
      userId,
      totalDealsMatched: logs.length,
      totalSavings,
      breakdown: productBreakdown
    };
  } catch (error) {
    throw new Error(`Failed to generate savings report: ${error.message}`);
  }
}

async function logSavingsRecord(data) {
  try {
    return await db.orm.public.SavingsLog.create({
      userId: data.userId,
      productId: data.productId,
      priceWhenTracked: data.priceWhenTracked,
      priceAtAlert: data.priceAtAlert,
      savingsAmount: data.savingsAmount
    });
  } catch (error) {
    console.error('Failed to write savings log:', error.message);
  }
}

module.exports = {
  getUserSavingsReport,
  logSavingsRecord
};