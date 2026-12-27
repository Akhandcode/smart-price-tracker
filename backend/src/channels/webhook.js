const axios = require('axios');
const { assertPublicHttpUrl } = require('../utils/urlSafety');

async function send({ destination, title, message, url, currentPrice }) {
  if (!destination) throw new Error('Custom webhook URL is missing');
  
  // 1. Re-check DNS to block Rebinding attacks
  await assertPublicHttpUrl(destination);

  const payload = {
    event: 'PRICE_DROPPED',
    data: { title, message, url, currentPrice, timestamp: new Date().toISOString() }
  };

  // 2. Standard POST request for generic JSON webhooks
  await axios.post(destination, payload, {
    headers: { 'Content-Type': 'application/json' },
    timeout: 5000, // Don't let custom webhooks hang our system
    maxRedirects: 0 // CRITICAL: Stop redirects to internal IPs like 169.254.169.254
  });

  return { success: true, channel: 'WEBHOOK' };
}

module.exports = { send };