const db = require('../config/db');
const { validateSnapshotPrice } = require('../utils/snapshotValidator');
const logger = require('../utils/logger');

async function getProductsForCheck(jobData = {}) {
  if (jobData.productId) {
    const product = await db.orm.public.Product
      .where({ id: jobData.productId })
      .select('id', 'url', 'active', 'checkInterval', 'nextCheckAt', 'site', 'currency')
      .first();
    if (product) return [product];
    return jobData.url ? [{ id: jobData.productId, url: jobData.url }] : [];
  }
  const products = await db.orm.public.Product
    .select('id', 'url', 'active', 'checkInterval', 'nextCheckAt', 'site', 'currency')
    .all();
  const now = Date.now();
  return products.filter((product) => product.active && (!product.nextCheckAt || new Date(product.nextCheckAt).getTime() <= now));
}

async function recordPrice(productId, numericPrice, title = null, imageUrl = null) {
  await db.orm.public.PriceSnapshot.create({ productId, price: numericPrice });
  
  const product = await db.orm.public.Product
    .where({ id: productId })
    .first();
    
  const intervalMinutes = product?.checkInterval || 360;
  const now = new Date();
  
  const updatePayload = {
    status: 'active',
    lastPrice: numericPrice,
    lastCheckedAt: now.toISOString(),
    nextCheckAt: new Date(now.getTime() + intervalMinutes * 60 * 1000).toISOString(),
  };

  if (title) {
    updatePayload.title = title;
  }
  if (imageUrl && !product?.imageUrl) {
    updatePayload.imageUrl = imageUrl;
  }

  await db.orm.public.Product.where({ id: productId }).update(updatePayload);
}

async function recordPrice(
  productId,
  numericPrice,
  title = null,
  imageUrl = null,
  options = {}
) {
  const { isRecheck = false } = options;

  // 1. Validate against the last 20 valid snapshots (skip quarantine on a confirmed re-check)
  let validation = { isSuspect: false, reason: null };
  if (!isRecheck) {
    const recentValid = await db.orm.public.PriceSnapshot
      .where({ productId, isSuspect: false })
      .orderBy([(snapshot) => snapshot.scrapedAt.asc()])
      .all();

    const recentPrices = recentValid.slice(-20).map((s) => Number(s.price));
    validation = validateSnapshotPrice(numericPrice, recentPrices);
  }

  // 2. If suspect: save quarantined row, increment counter, DO NOT overwrite Product.lastPrice
  if (validation.isSuspect) {
    await db.orm.public.PriceSnapshot.create({
      productId,
      price: numericPrice,
      isSuspect: true,
      suspectReason: validation.reason,
      recheckAttempted: false,
    });

    const existingStats = await db.orm.public.ProductStats
      .where({ productId })
      .first();

    if (existingStats) {
      await db.orm.public.ProductStats.where({ productId }).update({
        suspectReadingsCount: (existingStats.suspectReadingsCount || 0) + 1,
      });
    }

    logger.warn(
      { productId, price: numericPrice, reason: validation.reason },
      'Quarantined suspect price snapshot; skipping alerts and queuing one re-check'
    );

    return {
      isSuspect: true,
      suspectReason: validation.reason,
      shouldRecheck: true,
    };
  }

  // 3. Trusted reading (normal or confirmed re-check)
  await db.orm.public.PriceSnapshot.create({
    productId,
    price: numericPrice,
    isSuspect: false,
    suspectReason: null,
    recheckAttempted: isRecheck,
  });

  const product = await db.orm.public.Product
    .where({ id: productId })
    .first();

  const intervalMinutes = product?.checkInterval || 360;
  const now = new Date();

  const updatePayload = {
    status: 'active',
    lastPrice: numericPrice,
    lastCheckedAt: now.toISOString(),
    nextCheckAt: new Date(now.getTime() + intervalMinutes * 60 * 1000).toISOString(),
  };

  if (title) {
    updatePayload.title = title;
  }
  if (imageUrl && !product?.imageUrl) {
    updatePayload.imageUrl = imageUrl;
  }

  await db.orm.public.Product.where({ id: productId }).update(updatePayload);

  return {
    isSuspect: false,
    suspectReason: null,
    shouldRecheck: false,
  };
}

async function evaluateAlert(productId, numericPrice) {
  // Fetch product details alongside all user alerts watching this product
  const product = await db.orm.public.Product
    .where({ id: productId })
    .select('url', 'currency')
    .first();

  const alerts = await db.orm.public.PriceAlert
    .where({ productId })
    .all();

  if (!alerts || alerts.length === 0) return [];

  const evaluations = [];

  for (const alert of alerts) {
    const user = await db.orm.public.User
      .where({ id: alert.userId })
      .select('email')
      .first();

    const isBelowTarget = numericPrice <= alert.targetPrice;
    const isNewDrop = alert.lastNotifiedPrice == null || numericPrice < alert.lastNotifiedPrice;

    evaluations.push({
      productId,
      userId: alert.userId,
      targetPrice: alert.targetPrice,
      url: product?.url,
      currency: product?.currency || 'INR',
      shouldNotify: isBelowTarget && isNewDrop,
      userEmail: user?.email
    });
  }

  return evaluations;
}

async function markNotified(userId, productId, numericPrice) {
  await db.orm.public.PriceAlert.where({ userId, productId }).update({
    lastNotifiedPrice: numericPrice
  });
}

async function markFailed(productId, error) {
  const status = error.code === 'BLOCKED_BY_CAPTCHA' ? 'blocked' : 'failed';
  const product = await db.orm.public.Product
    .where({ id: productId })
    .select('checkInterval')
    .first();
  const intervalMinutes = product?.checkInterval || 360;
  const now = new Date();
  await db.orm.public.Product.where({ id: productId }).update({
    status,
    lastCheckedAt: now.toISOString(),
    nextCheckAt: new Date(now.getTime() + intervalMinutes * 60 * 1000).toISOString(),
  });
  return status;
}

async function getHistory(productId, range = 'all') {
  const numericId = typeof productId === 'string' ? parseInt(productId, 10) : productId;
  let snapshots = await db.orm.public.PriceSnapshot
    .where({ productId: numericId, isSuspect: false })
    .orderBy([(snapshot) => snapshot.scrapedAt.asc()])
    .all();

  if (range && range !== 'all') {
    const days = range === '7d' ? 7 : (range === '30d' ? 30 : (range === '90d' ? 90 : null));
    if (days) {
      const since = new Date(Date.now() - days * 864e5);
      snapshots = snapshots.filter((s) => new Date(s.scrapedAt).getTime() >= since.getTime());
    }
  }

  return snapshots;
}

module.exports = { getProductsForCheck, recordPrice, evaluateAlert, recordPrice,markFailed, getHistory, markNotified };