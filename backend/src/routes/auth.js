const express = require('express');
const router = express.Router();
const rateLimit = require('express-rate-limit');
const { register, login, getMe, changePassword, deleteMe } = require('../controllers/auth');
const validate = require('../middlewares/validate');
const verifyToken = require('../middlewares/auth');
const { registerSchema, changePasswordSchema, deleteAccountSchema } = require('../validations/schemas');

// Blocks IP after 5 failed/successful login attempts within 15 minutes
const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, 
    max: 5, 
    message: { error: 'Too many login attempts. Please try again after 15 minutes.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Blocks IP after 10 registration attempts per hour 
const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000, 
    max: 10, 
    message: { error: 'Too many accounts created from this IP. Please try again later.' },
    standardHeaders: true,
    legacyHeaders: false,
});

// Chain the rate limiters and validation middleware
router.post('/register', registerLimiter, validate(registerSchema), register);
router.post('/login', loginLimiter, login);
router.get('/me', verifyToken, getMe);
router.post('/change-password', verifyToken, validate(changePasswordSchema), changePassword);
router.delete('/me', verifyToken, validate(deleteAccountSchema), deleteMe);

module.exports = router;