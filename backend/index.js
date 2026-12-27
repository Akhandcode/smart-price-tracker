require('dotenv').config();

// 1. Validate environment variables at boot
require('./src/config/env');

const app = require('./src/app');
const db = require('./src/config/db');
const { boss,startQueue } = require('./src/jobs/queue');

const PORT = process.env.PORT || 5000;

// Read process split flags (default to true)
const RUN_API = process.env.RUN_API !== 'false';
const RUN_WORKER = process.env.RUN_WORKER !== 'false';

let server;

async function start() {
  await db.connect({ url: process.env.DATABASE_URL });

  if (db.orm) {
    console.log("✅ Database ORM initialized.");
  }

  // Start API Server only if RUN_API is true
  if (RUN_API) {
    server = app.listen(PORT, () => {
      console.log(`Health Check: http://localhost:${PORT}/health`);
      console.log(`Products API: http://localhost:${PORT}/api/products`);
      console.log(`API server is listening on port ${PORT}`);
    });
  } else {
    console.log("ℹ️ RUN_API is set to false. Skipping HTTP server start.");
  }

  // Start Background Workers only if RUN_WORKER is true
  if (RUN_WORKER) {
    await startQueue();
    console.log("👷 Background workers started successfully.");
  } else {
    console.log("ℹ️ RUN_WORKER is set to false. Skipping worker queue start.");
  }
}

// 2. Graceful Shutdown Handler
async function shutdown(signal) {
  console.log(`\nReceived ${signal}. Starting graceful shutdown...`);

  // Close HTTP server first (stop accepting new requests)
  if (server) {
    await new Promise((resolve) => {
      server.close(() => {
        console.log('HTTP server closed.');
        resolve();
      });
    });
  }

  try {
    // Stop pg-boss gracefully with a timeout
    if (boss && typeof boss.stop === 'function') {
      await boss.stop({ graceful: true, timeout: 30000 });
      console.log('Background job queue stopped.');
    }

    // Disconnect the database client using whatever your config/db.js exposes
    if (db && typeof db.disconnect === 'function') {
      await db.disconnect();
      console.log('Database connection closed.');
    } else if (db && db.pool && typeof db.pool.end === 'function') {
      await db.pool.end();
      console.log('Database pool ended.');
    }

    console.log('Graceful shutdown complete.');
    process.exit(0);
  } catch (err) {
    console.error('Error during graceful shutdown:', err);
    process.exit(1);
  }
}

// Register termination signals
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

start().catch((error) => {
  console.error('Failed to start server:', error);
  process.exitCode = 1;
});

module.exports = app;