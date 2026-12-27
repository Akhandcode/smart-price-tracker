const express = require('express');
const validate = require('../middlewares/validate');
const { createProductSchema, updateProductScheduleSchema } = require('../models/product');
const { productParamsSchema } = require('../validations/schemas');
const productController = require('../controllers/product');
const ssrfGuard = require('../middlewares/ssrfGuard');
const rateLimit = require('express-rate-limit');
const verifyToken = require('../middlewares/auth');
const router = express.Router();

const refreshLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 3,
  message: { error: 'Too many refresh requests. Please try again later.' },
});

const rearmLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many re-arm requests. Please try again later.' },
});

// Auth is already enforced in app.js, keep verifyToken for standalone router mounts
router.use(verifyToken);

// Standard CRUD
router.get('/', productController.getProducts);
router.get('/:id', productController.getProduct);
router.delete('/:id', productController.deleteProduct);
router.patch('/:id/share', verifyToken, productController.shareProduct);

// Chained middlewares for POST: protect against SSRF, then validate payload
router.patch('/:id', productController.updateProduct);
router.post('/', ssrfGuard, validate(createProductSchema), productController.createProduct);
router.patch('/:id/schedule', validate(updateProductScheduleSchema), productController.updateProductSchedule);

// Sub-resources
router.get('/:id/history', productController.getProductHistory);
router.get('/:id/alternatives', productController.getAlternatives);
router.post('/:id/refresh', verifyToken, refreshLimiter, productController.refreshProductPrice);
router.post('/:id/rearm', rearmLimiter, validate(productParamsSchema, 'params'), productController.rearmProductAlert);

module.exports = router;