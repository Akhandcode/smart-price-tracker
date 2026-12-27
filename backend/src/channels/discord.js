const axios = require('axios');
const { assertPublicHttpUrl } = require('../utils/urlSafety');

async function send({ destination, title, message, url, currentPrice }) {
  if (!destination) throw new Error('Discord webhook URL is missing');

  // 1. Strict validation: Must be a Discord domain and a webhook path
  const u = await assertPublicHttpUrl(destination, { allowedHosts: ['discord.com', 'discordapp.com'] });
  if (!u.pathname.startsWith('/api/webhooks/')) {
    throw new Error('Invalid Discord webhook path');
  }

  const payload = {
    embeds: [{
      title: title,
      description: message,
      url: url,
      color: 5814783, // A nice alert color
      fields: [
        { name: 'Current Price', value: `₹${currentPrice}`, inline: true }
      ],
      timestamp: new Date().toISOString()
    }]
  };

  // 2. Prevent hangs and redirect attacks
  await axios.post(destination, payload, {
    timeout: 5000,
    maxRedirects: 0
  });
  return { success: true, channel: 'DISCORD' };
}

module.exports = { send };