const db = require('../config/db');
const discordChannel = require('../channels/discord');
const webhookChannel = require('../channels/webhook');
const emailChannel = require('../channels/email');
const telegramChannel = require('../channels/telegram');

async function dispatchNotification({ userId, title, message, url, currentPrice }) {
  const channels = await db.orm.public.NotificationChannel
    .where({ userId, enabled: true })
    .all();

  if (!channels || channels.length === 0) {
    console.log(`[Dispatcher] No active notification channels for User ${userId}`);
    return [];
  }

  const sendPromises = channels.map((channel) => {
    const payload = {
      destination: channel.destination,
      title,
      message,
      url,
      currentPrice,
    };

    switch (channel.type) {
      case 'DISCORD':
        return discordChannel.send(payload);
      case 'WEBHOOK':
        return webhookChannel.send(payload);
      case 'TELEGRAM':
        return telegramChannel.send(payload);
      case 'EMAIL':
        return emailChannel.send(payload);
      default:
        return Promise.reject(new Error(`Unsupported channel type: ${channel.type}`));
    }
  });

  const results = await Promise.allSettled(sendPromises);

  results.forEach((result, index) => {
    const type = channels[index].type;
    if (result.status === 'fulfilled') {
      console.log(`[Dispatcher] Successfully sent ${type} alert to User ${userId}`);
    } else {
      console.error(`[Dispatcher] Failed to send ${type} alert to User ${userId}:`, result.reason.message);
    }
  });

  return results;
}

module.exports = { dispatchNotification };
