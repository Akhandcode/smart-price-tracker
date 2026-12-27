const express = require('express');
const router = express.Router();
const { getSavingsReport } = require('../controllers/savings');
const verifyToken = require('../middlewares/auth');

// GET /api/users/me/savings-report (or dynamic by userId)
router.get('/me/savings-report', verifyToken, getSavingsReport);

module.exports = router;
