const db = require('../config/db');
const discordChannel = require('../channels/discord');
const webhookChannel = require('../channels/webhook');
const emailChannel = require('../channels/email');
const telegramChannel = require('../channels/telegram');

async function testNotificationChannel(req, res) {
  try {
    const channelId = parseInt(req.params.id, 10);
    const userId = req.user?.id || req.user?.userId;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // 1. Strict IDOR check: Confirm the logged-in user owns this channel
    const channel = await db.orm.public.NotificationChannel.where({ id: channelId, userId }).first();
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found or unauthorized' });
    }

    // 2. Prepare a sample payload matching what adapters expect
    const samplePayload = {
      destination: channel.destination,
      title: 'Price Tracker Test Notification',
      message: 'This is a test alert from your Price Tracker!',
      url: 'https://www.amazon.in',
      currentPrice: 999.00,
    };

    console.log(`[Test] Sending payload to ${channel.type} channel ID ${channelId}...`);

    // 3. Trigger the actual adapters (Webhook, Discord, Email, Telegram)
    switch (channel.type) {
      case 'DISCORD':
        await discordChannel.send(samplePayload);
        break;
      case 'WEBHOOK':
        await webhookChannel.send(samplePayload);
        break;
      case 'EMAIL':
        await emailChannel.send(samplePayload);
        break;
      case 'TELEGRAM':
        await telegramChannel.send(samplePayload);
        break;
      default:
        return res.status(400).json({ error: `Unsupported channel type: ${channel.type}` });
    }

    return res.json({ 
      message: 'Test notification sent successfully', 
      channelId: channel.id,
      type: channel.type,
    });
  } catch (error) {
    console.error('Error testing channel:', error);
    return res.status(500).json({ error: error.message || 'Internal server error or adapter failure' });
  }
}

module.exports = { testNotificationChannel };