const express = require('express');
const router = express.Router();
const { getTrendingFeed } = require('../controllers/trending');

// GET /api/trending?limit=20
router.get('/', getTrendingFeed);

module.exports = router;