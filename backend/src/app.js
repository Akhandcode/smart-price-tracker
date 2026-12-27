const express = require('express');
const pinoHttp = require('pino-http');
const cors = require('cors');
const helmet = require('helmet');
const swaggerUi = require('swagger-ui-express');
const { swaggerSpec } = require('./swagger');
const db = require('./config/db');
const { stats } = require('./utils/jobStats');
const errorHandler = require('./middlewares/errorHandler');
const logger = require('./utils/logger');
const statsRoutes = require('./routes/stats');
const { apiLimiter } = require('./middlewares/rateLimiter');
const verifyToken = require('./middlewares/auth');

// Import Routers & Controllers
const authRoutes = require('./routes/auth');
const publicRoutes = require('./routes/public');
const productRoutes = require('./routes/product');
const savingsRoutes = require('./routes/savings');
const { getPublicProduct } = require('./controllers/product');
const insightRoutes = require('./routes/insight');
const trendingRoutes = require('./routes/trending');
const notificationRoutes = require('./routes/notification');
const notificationChannelRoutes = require('./routes/notificationChannel');
const productController = require('./controllers/product');


const app = express();

// Global Security & Parsing Middlewares
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({
  origin: (process.env.CORS_ORIGINS || 'http://localhost:5173').split(','),
  credentials: true,
}));
app.use(express.json());
app.use(pinoHttp({ logger }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// 1. Fully Public & Auth Routes (No token required)
app.use('/api/auth', authRoutes);
app.use('/api/public', publicRoutes); // Priority 10: Public shareable product pages
app.use('/api/stats', statsRoutes);

// 2. Protected Routes Group (Require Authentication & Rate Limiting)
app.use('/api/products', verifyToken, apiLimiter, productRoutes);
app.use('/api/products', verifyToken, insightRoutes);
app.use('/api/users', verifyToken, apiLimiter, savingsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/trending', verifyToken, apiLimiter, trendingRoutes);
app.use('/api/notifications/channels', verifyToken, apiLimiter, notificationChannelRoutes);

// Additional Protected Endpoints
app.get('/api/test-email', verifyToken, productController.sendTestEmail);

// Root & Health Checks
app.get('/', (req, res) => {
    res.json({
        message: 'Price Tracker API is running',
        status: 'ok',
    });
});

app.get('/health', (req, res) => {
    res.json({ status: 'ok' });
});
app.use(errorHandler);

module.exports = app;