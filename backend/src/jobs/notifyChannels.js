const { dispatchNotification } = require('../services/notificationDispatcher');

async function handlePriceDropped(job) {
  // Extract payload from the pg-boss event
  const { userId, productId, url, currentPrice, targetPrice, title } = job.data;

  const fallbackTitle = title || `Price Drop Alert for Product #${productId}`;
  const message = `Good news! The price dropped to ₹${currentPrice}, hitting your target of ₹${targetPrice}.`;

  await dispatchNotification({
    userId,
    title: fallbackTitle,
    message,
    url,
    currentPrice
  });
}

module.exports = { handlePriceDropped };