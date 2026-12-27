const express = require('express');
const router = express.Router();

// Adjust the paths to your middlewares if they are located elsewhere
const verifyToken = require('../middlewares/auth'); 
const requireAdmin = require('../middlewares/admin');
const { getJobStats,getScraperHealth } = require('../controllers/stats');

// The route becomes /api/stats/jobs when mounted in app.js
router.get('/jobs', verifyToken, requireAdmin, getJobStats);
router.get('/health', verifyToken, requireAdmin,getScraperHealth);

module.exports = router;