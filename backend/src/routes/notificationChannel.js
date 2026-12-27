const express = require('express');
const router = express.Router();
const { getChannels, addChannel, removeChannel } = require('../controllers/notificationChannel');

// GET /api/notifications/channels/:userId
router.get('/', getChannels);

// POST /api/notifications/channels
router.post('/', addChannel);

// DELETE /api/notifications/channels/:id
router.delete('/:id', removeChannel);

module.exports = router;