const puppeteer = require("puppeteer-extra");
const logger = require("../utils/logger");
const StealthPlugin = require("puppeteer-extra-plugin-stealth");
const { proxies } = require("../config/env");
const { stats } = require("../utils/jobStats");
const { PRICE_UPDATED } = require("../events/eventNames");
const { getScraper } = require("../scrapers");
const db = require("../config/db");
const priceService = require("../services/price");

puppeteer.use(StealthPlugin());

const BLOCKED_RESOURCE_TYPES = new Set(['image', 'media', 'font']);
if (process.env.BLOCK_STYLESHEETS === 'true') {
  BLOCKED_RESOURCE_TYPES.add('stylesheet');
}

const browserPool = [];
const MAX_BROWSERS = 1;
const MAX_PAGES_PER_BROWSER = 1;

let proxyIndex = 0;

function getNextProxy() {
  if (!proxies || proxies.length === 0) return null;
  const proxy = proxies[proxyIndex % proxies.length];
  proxyIndex += 1;
  return proxy;
}

async function acquireBrowser() {
  const availableBrowser = browserPool
    .filter(
      (entry) => entry.browser.connected && entry.pages < MAX_PAGES_PER_BROWSER,
    )
    .sort((first, second) => first.pages - second.pages)[0];

  if (availableBrowser) {
    availableBrowser.pages += 1;
    return availableBrowser;
  }

  if (browserPool.length < MAX_BROWSERS) {
    const proxy = getNextProxy();
    const args = [
      "--no-sandbox",
      "--disable-setuid-sandbox",
      "--disable-dev-shm-usage",
    ];

    if (proxy) {
      args.push(`--proxy-server=${proxy.server}`);
      logger.info({ proxy: proxy.redacted }, "Launching browser with proxy");
    }

    const browser = await puppeteer.launch({ headless: true, args });
    const entry = { browser, pages: 1, proxy };
    browserPool.push(entry);
    browser.on("disconnected", () => {
      const index = browserPool.indexOf(entry);
      if (index !== -1) browserPool.splice(index, 1);
    });
    return entry;
  }

  await new Promise((resolve) => setTimeout(resolve, 250));
  return acquireBrowser();
}

function releaseBrowser(entry) {
  if (entry) entry.pages = Math.max(0, entry.pages - 1);
}

async function discardBrowser(entry) {
  if (!entry) return;
  const index = browserPool.indexOf(entry);
  if (index !== -1) browserPool.splice(index, 1);
  if (entry.browser.connected) await entry.browser.close().catch(() => {});
}

function mapErrorToOutcome(error) {
  const code = error?.code || "";
  if (code === "BLOCKED_BY_CAPTCHA") return "CAPTCHA";
  if (code === "BLOCKED_E002") return "E002";
  if (code === "PRODUCT_UNAVAILABLE") return "UNAVAILABLE";
  if (code === "PRICE_ELEMENT_NOT_FOUND") return "SELECTOR_ERROR";
  if (
    error?.name === "TimeoutError" ||
    /timeout/i.test(error?.message || "")
  ) {
    return "TIMEOUT";
  }
  return "OTHER";
}

async function logScrapeAttempt({ productId, site, outcome, durationMs, attempt }) {
  if (!productId) return;
  try {
    await db.orm.public.ScrapeAttempt.create({
      productId,
      site,
      outcome,
      durationMs: Math.max(0, Math.round(durationMs)),
      attempt,
    });
  } catch (err) {
    logger.warn({ err: err.message, productId, site, outcome }, "Failed to persist ScrapeAttempt");
  }
}


async function scrapeWithRetry(scraperFn, meta, maxRetries = 3, delay = 2000) {
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    const startMs = Date.now();
    try {
      const result = await scraperFn();
      await logScrapeAttempt({
        productId: meta.productId,
        site: meta.site,
        outcome: "SUCCESS",
        durationMs: Date.now() - startMs,
        attempt,
      });
      return result;
    } catch (error) {
      const code = error.code || "UNKNOWN";
      await logScrapeAttempt({
        productId: meta.productId,
        site: meta.site,
        outcome: mapErrorToOutcome(error),
        durationMs: Date.now() - startMs,
        attempt,
      });

      logger.warn(
        { attempt, maxRetries, code, err: error.message },
        "Scrape attempt failed",
      );

      if (code === "BLOCKED_BY_CAPTCHA" || attempt === maxRetries) {
        throw error;
      }

      if (code === "BLOCKED_E002") {
        const e002MaxAttempts = 2;
        if (attempt >= e002MaxAttempts) throw error;
        const e002BackoffMs = 15000;
        logger.warn(
          { attempt, e002BackoffMs, code },
          "Flipkart E002 block detected; backing off before final retry",
        );
        await new Promise((resolve) => setTimeout(resolve, e002BackoffMs));
        continue;
      }

      await new Promise((resolve) =>
        setTimeout(resolve, delay * Math.pow(2, attempt - 1)),
      );
    }
  }
}

async function scrapeProduct(url, productId) {
  const scraper = getScraper(url);
  if (!scraper) {
    throw new Error(`Unsupported domain for URL: ${url}`);
  }
  return scrapeWithRetry(async () => {
    const browserEntry = await acquireBrowser();
    try {
      const page = await browserEntry.browser.newPage();
      try {
        if (browserEntry.proxy?.username) {
          await page.authenticate({
            username: browserEntry.proxy.username,
            password: browserEntry.proxy.password || "",
          });
        }
        await page.setViewport({ width: 1920, height: 1080 });
        await page.setUserAgent(
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120.0.0.0 Safari/537.36",
        );

        let transferredBytes = 0;
        const interceptionEnabled =
          process.env.DISABLE_REQUEST_INTERCEPTION !== "true";

        if (interceptionEnabled) {
          await page.setRequestInterception(true);
          page.on("request", (req) => {
            if (BLOCKED_RESOURCE_TYPES.has(req.resourceType())) {
              req.abort().catch(() => {});
            } else {
              req.continue().catch(() => {});
            }
          });
        }

        page.on("response", (res) => {
          const len = Number(res.headers()["content-length"]);
          if (!Number.isNaN(len)) transferredBytes += len;
        });

        const result = await scraper.extractPrice(page, url);
        logger.info(
          {
            site: scraper.id,
            transferredKB: Math.round(transferredBytes / 1024),
            interceptionEnabled,
          },
          "Scrape bandwidth measured",
        );
        return result;
      } finally {
        if (!page.isClosed()) await page.close();
      }
    } catch (error) {
      if (error.message.includes("frame was detached"))
        await discardBrowser(browserEntry);
      throw error;
    } finally {
      releaseBrowser(browserEntry);
    }
  }, { productId, site: scraper.id });
}

async function processProduct(product, jobId, boss, options = {}) {
  const isRecheck = Boolean(options.isRecheck);
  const jobLogger = logger.child({ jobId, productId: product.id, isRecheck });
  jobLogger.info("Starting price check");

  if (product.active === false) {
    jobLogger.info("Product is inactive. Halting scheduled checks.");
    return;
  }

  let queuedRecheck = false;

  try {
    const scrapeResult = await scrapeProduct(product.url, product.id);
    if (!scrapeResult) return;

    const numericPrice =
      typeof scrapeResult === "object" ? scrapeResult.price : scrapeResult;
    const title = typeof scrapeResult === "object" ? scrapeResult.title : null;
    const imageUrl =
      typeof scrapeResult === "object" ? scrapeResult.imageUrl : null;

    jobLogger.info({ price: numericPrice, title, imageUrl }, "Price found");

    // 1. Validate and save snapshot (quarantines suspect readings)
    const recordResult = await priceService.recordPrice(
      product.id,
      numericPrice,
      title,
      imageUrl,
      { isRecheck },
    );

    if (recordResult.isSuspect) {
      jobLogger.warn(
        { reason: recordResult.suspectReason },
        "Suspect price quarantined; skipping PRICE_UPDATED event",
      );

      if (recordResult.shouldRecheck) {
        await boss.send(
          "check-price",
          {
            productId: product.id,
            url: product.url,
            isRecheck: true,
          },
          {
            priority: 10,
            startAfter: 30, // re-check once after 30 seconds
            singletonKey: `price-recheck-product-${product.id}`,
          },
        );
        queuedRecheck = true;
        jobLogger.info("Queued single re-check for suspect price");
      }

      stats.checkPrice.success++;
      stats.checkPrice.lastRunAt = new Date().toISOString();
      return;
    }

    jobLogger.info("Price snapshot, title, & image saved");

    // 2. Emit PRICE_UPDATED only for trusted readings
    await boss.send(PRICE_UPDATED, {
      productId: product.id,
      currentPrice: numericPrice,
      url: product.url,
    });

    jobLogger.info("Emitted PRICE_UPDATED event");
    stats.checkPrice.success++;
    stats.checkPrice.lastRunAt = new Date().toISOString();
  } catch (error) {
    await priceService.markFailed(product.id, error);
    jobLogger.error(
      { err: error.message, code: error.code || "UNKNOWN" },
      "Failed to scrape product",
    );
    stats.checkPrice.failed++;
    stats.checkPrice.lastRunAt = new Date().toISOString();
  } finally {
    // Only schedule the regular next check if we aren't waiting on an immediate re-check
    if (!queuedRecheck && product.active && product.checkInterval) {
      const intervalSeconds = product.checkInterval * 60;
      const nextCheckDate = new Date(Date.now() + intervalSeconds * 1000);

      await db.orm.public.Product.where({ id: product.id }).update({
        lastCheckedAt: new Date().toISOString(),
        nextCheckAt: nextCheckDate.toISOString(),
      });

      await boss.send(
        "check-price",
        {
          productId: product.id,
          url: product.url,
        },
        {
          startAfter: intervalSeconds,
          singletonKey: `price-check-product-${product.id}`,
          retryLimit: 3,
          retryBackoff: true,
          retryDelay: 15,
        },
      );

      jobLogger.info(
        { nextCheckAt: nextCheckDate.toISOString() },
        "Scheduled next check",
      );
    }
  }
}

module.exports = { processProduct };
