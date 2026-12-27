const express = require('express');
const router = express.Router();
const { getPublicProduct } = require('../controllers/product');
const { publicLimiter } = require('../middlewares/rateLimiter');

// Apply the stricter public rate limiter
router.use(publicLimiter);

// GET /api/public/products/:slug
router.get('/products/:slug', getPublicProduct);

module.exports = router;