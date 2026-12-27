const { PgBoss } = require("pg-boss");
const logger = require("../utils/logger");
const { processProduct } = require("./checkPrice");
const { PRICE_UPDATED } = require("../events/eventNames");
const { handlePriceDropped } = require("./notifyChannels");
const { handleMatchProductsJob } = require('./matchProducts');
const { handleSavingsLogJob } = require('./logSavings');
const {
  CLEANUP_QUEUE,
  handleCleanupScrapeAttempts,
} = require('./cleanupScrapeAttempts');
const { handleUpdateTrendingJob } = require('./updateTrending');
const { handleGenerateExplanationJob } = require('./generateExplanation');
const computeProductStats = require("./computeStats");

const priceService = require("../services/price");
const notificationService = require("../services/notification");

// Initialize pg-boss with your database connection
const boss = new PgBoss({
  connectionString: process.env.DATABASE_URL,
  max: 5, // pool size for pg-boss
  application_name: "pricetracker_queue",
});

// Log any queue-level errors through Pino
boss.on("error", (error) =>
  logger.error({ err: error.message }, "pg-boss error"),
);

async function startQueue() {
  await boss.start();
  await boss.createQueue(CLEANUP_QUEUE).catch(() => {});
await boss.schedule(CLEANUP_QUEUE, '0 3 * * *', {}, { tz: 'UTC' });
await boss.work(CLEANUP_QUEUE, async () => {
  await handleCleanupScrapeAttempts();
});
  logger.info("Background Job Queue (pg-boss) started successfully");

 await boss.createQueue("check-price");
  await boss.createQueue(PRICE_UPDATED);

  // Set up the Notification worker
  await boss.createQueue("PRICE_DROPPED");
  await boss.work("PRICE_DROPPED", async (jobs) => {
    for (const job of jobs) {
      await handlePriceDropped(job);
    }
  });

  await boss.createQueue("PRODUCT_CREATED");
await boss.work("PRODUCT_CREATED", async (jobs) => {
  for (const job of jobs) {
    await handleMatchProductsJob(job);
  }
});

await boss.createQueue("GENERATE_EXPLANATION");
await boss.work("GENERATE_EXPLANATION", async (jobs) => {
  for (const job of jobs) {
    await handleGenerateExplanationJob(job);
  }
});


  // Set up the Savings Log worker
  await boss.createQueue("LOG_SAVINGS");
  await boss.work("LOG_SAVINGS", async (jobs) => {
    for (const job of jobs) {
      await handleSavingsLogJob(job);
    }
  });

  // Inside your startQueue() function:
await boss.createQueue("UPDATE_TRENDING");
await boss.work("UPDATE_TRENDING", async () => {
  await handleUpdateTrendingJob();
});
await boss.schedule("UPDATE_TRENDING", "0 */6 * * *", {});


  const schedule = process.env.PRICE_CHECK_SCHEDULE || "*/5 * * * *";
  if (process.env.ENABLE_PRICE_SCHEDULE !== "false") {
    await boss.schedule("check-price", schedule, {});
  } else {
    await boss.unschedule("check-price");
  }

  // pg-boss v12 passes a batch of jobs to the worker callback.
  await boss.work("check-price", {
    teamSize: 1,
    teamConcurrency: 1,
    batchSize: 1
  }, async (jobs) => {
    for (const job of jobs) {
      const products = await priceService.getProductsForCheck(job.data);
      for (const product of products) {
        await processProduct(product, job.id, boss);
      }
    }
  });

  // pg-boss v12 also delivers event jobs as a batch.
  await boss.work(PRICE_UPDATED, async (jobs) => {
    for (const job of jobs) {
      const { productId, currentPrice, url } = job.data;
      logger.info(
        { productId, currentPrice },
        `Event Received: ${PRICE_UPDATED}`,
      );

      try {
        await computeProductStats(job);

        await boss.send(
  "GENERATE_EXPLANATION",
  { productId },
  { singletonKey: `explain-product-${productId}` }
);

        // Find every user watching this product
        const evaluations = await priceService.evaluateAlert(
          productId,
          currentPrice,
        );

        for (const alert of evaluations) {
          if (alert.shouldNotify) {
            logger.info(
              { user: alert.userEmail, target: alert.targetPrice },
              "Price alert triggered",
            );

            try {
              // Send the email
              await boss.send("PRICE_DROPPED", {
                userId: alert.userId,
                title: "Price Drop Alert!",
                message: `The price for your tracked item has dropped.`,
                url: url,
                currentPrice: currentPrice,
              });

              await boss.send("LOG_SAVINGS", {
                userId: alert.userId,
                productId: productId,
                initialPrice: alert.targetPrice, 
                currentPrice: currentPrice
              });

              // Lock in the notification so we don't spam them
              await priceService.markNotified(
                alert.userId,
                alert.productId,
                currentPrice,
              );
              logger.info(
                { user: alert.userEmail },
                "Email sent and notification state locked.",
              );
            } catch (emailError) {
              logger.error(
                { err: emailError.message, user: alert.userEmail },
                "Failed to send alert email",
              );
            }
          }
        }
      } catch (error) {
        logger.error(
          { err: error.message, productId },
          "Failed to process PRICE_UPDATED event",
        );
      }
    }
  });
}

module.exports = { boss, startQueue };
