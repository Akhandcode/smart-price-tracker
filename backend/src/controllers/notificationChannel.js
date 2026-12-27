const db = require('../config/db');
const { z } = require('zod');
const { assertPublicHttpUrl } = require('../utils/urlSafety');

const channelSchema = z.object({
  type: z.enum(['EMAIL', 'DISCORD', 'TELEGRAM', 'WEBHOOK']),
  destination: z.string().min(1),
  enabled: z.boolean().optional().default(true)
});

// Helper to safely get the user ID depending on your auth middleware structure
function getUserId(req) {
  return req.user?.id || req.user?.userId || req.userId;
}

async function getChannels(req, res) {
  try {
    const userId = getUserId(req); // FIXED
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const channels = await db.orm.public.NotificationChannel
      .where({ userId })
      .all();
    res.json(channels);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function addChannel(req, res) {
  let parsed;
  let userId;

  try {
    parsed = channelSchema.parse(req.body);
    
    userId = getUserId(req); // FIXED
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });
    
    const existing = await db.orm.public.NotificationChannel.where({
      userId,
      type: parsed.type,
      destination: parsed.destination,
    }).first();
    if (existing) return res.status(200).json(existing);

    parsed.userId = userId;

    // SSRF and Destination Validation
    if (parsed.type === 'WEBHOOK') {
      await assertPublicHttpUrl(parsed.destination);
    } else if (parsed.type === 'DISCORD') {
      const u = await assertPublicHttpUrl(parsed.destination, { allowedHosts: ['discord.com', 'discordapp.com'] });
      if (!u.pathname.startsWith('/api/webhooks/')) {
        throw new Error('Invalid Discord webhook URL path');
      }
    } else if (parsed.type === 'TELEGRAM') {
      if (!/^@?\w+$/.test(parsed.destination) && isNaN(parsed.destination)) {
         throw new Error('Invalid Telegram destination. Must be a numeric ID or @username');
      }
    }

    const channel = await db.orm.public.NotificationChannel.create(parsed);
    res.status(201).json(channel);
  } catch (error) {
    if (error.code === '23505' && parsed && userId) {
      const existing = await db.orm.public.NotificationChannel.where({
        userId,
        type: parsed.type,
        destination: parsed.destination,
      }).first();
      if (existing) return res.status(200).json(existing);
    }
    res.status(400).json({ error: error.errors || error.message });
  }
}

async function removeChannel(req, res) {
  try {
    const id = parseInt(req.params.id, 10);
    const userId = getUserId(req); // FIXED
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const channel = await db.orm.public.NotificationChannel.where({ id, userId }).first();
    
    if (!channel) {
      return res.status(404).json({ error: 'Channel not found or unauthorized' });
    }

    await db.orm.public.NotificationChannel.where({ id, userId }).delete();
    res.status(200).json({ message: 'Channel removed' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

module.exports = { getChannels, addChannel, removeChannel };