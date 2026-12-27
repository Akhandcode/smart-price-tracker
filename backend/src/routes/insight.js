const express = require('express');
const router = express.Router();
const { getProductInsight } = require('../controllers/insight');
const validate = require('../middlewares/validate');
const { insightParamsSchema } = require('../validations/schemas');

// Mounts to /api/products/:id/insight
router.get('/:id/insight', validate(insightParamsSchema, 'params'), getProductInsight);

module.exports = router;