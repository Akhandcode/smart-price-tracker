const express = require('express');
const router = express.Router();

// Adjust the auth middleware path if needed
const verifyToken = require('../middlewares/auth');
const { testNotificationChannel } = require('../controllers/notification');

// Route: POST /api/notifications/channels/:id/test
router.post('/channels/:id/test', verifyToken, testNotificationChannel);

module.exports = router;