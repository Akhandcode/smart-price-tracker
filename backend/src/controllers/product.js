const { z } = require('zod');
const db = require('../config/db');
const {boss} = require('../jobs/queue');
const priceService = require('../services/price');
const crypto = require('crypto');
const { canonicalizeProductUrl } = require('../utils/canonicalizeUrl');
const { getScraper } = require('../scrapers');
const notificationService = require('../services/notification');
const { matchProductAcrossPlatforms } = require('../services/productMatcher');
const { createProductSchema } = require('../validations/schemas');
const logger = require('../utils/logger');

const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional().default(''),
});

async function createProduct(req, res) {
    try {
        const { url, targetPrice, checkInterval } = req.body;

        const userId = req.user.id || req.user.userId;
        if (!userId) {
            return res.status(401).json({ error: 'Unauthorized user' });
        }
        const cleanUrl = canonicalizeProductUrl(url);
        const scraper = getScraper(cleanUrl);
        const siteName = scraper?.id || 'unknown';

        // 2. Check if product already exists to support multiple watchers
       let product = await db.orm.public.Product.where({ url: cleanUrl }).first();
        let isNewProduct = false;

        // 3. Create product if it's completely new (No userId or targetPrice here)
        if (!product) {
			isNewProduct = true;
            product = await db.orm.public.Product.create({
                url:cleanUrl,
                site: siteName,
                currency: 'INR',
                status: 'pending',
                active: true,
                checkInterval: checkInterval || 360,
                nextCheckAt: new Date().toISOString(),
            });
        }

        // 4. Check if this specific user already has an alert for this product
        const existingAlert = await db.orm.public.PriceAlert.where({ 
            userId: userId, 
            productId: product.id 
        }).first();

        //  Create the watcher link in the junction table if they aren't already watching it
        if (!existingAlert) {
            await db.orm.public.PriceAlert.create({
                userId: userId,
                productId: product.id,
                targetPrice: targetPrice ? parseFloat(targetPrice) : 0,
            });
        }
        else if(targetPrice) 
          {
             await db.orm.public.PriceAlert.where({ userId, productId: product.id }).update({
        targetPrice: parseFloat(targetPrice),
    });

        }

        // 5. Queue the initial scrape job
        const jobId = await boss.send('check-price', {
            productId: product.id,
            url: product.url,
        }, { singletonKey: `price-check-product-${product.id}`, retryLimit: 3, retryBackoff: true, retryDelay: 15 });

        // if (isNewProduct) {
  // Fire off the Priority 8 Ditto matcher
  await boss.send('PRODUCT_CREATED', { productId: product.id },{ startAfter: 15 });
// }


        return res.status(201).json({ 
            message: 'Product added and scraping job queued',
            product: { id: product.id, url: product.url },
            jobId,
        });
    } catch (error) {
        // Upgraded to your new structured logger
        if (typeof logger !== 'undefined') {
            logger.error({ err: error.message }, 'Error adding product');
        } else {
            console.error('Error adding product:', error);
        }
        return res.status(500).json({ error: 'Internal server error' });
    }
}

async function getProducts(req, res) {
  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // 1. Zod safely parses the query (e.g., ?page=2&limit=5&search=iphone)
    const { page, limit, search } = paginationSchema.parse(req.query || {});
    const offset = (page - 1) * limit;
    const normalizedSearch = search.toLowerCase();

    // 2. Fetch all alerts for user and pair with products
    const alerts = await db.orm.public.PriceAlert.where({ userId }).all();
    const reversedAlerts = alerts.slice().reverse();

    const matchedItems = [];
    for (const alert of reversedAlerts) {
      const product = await db.orm.public.Product.where({ id: alert.productId }).first();
      if (!product) continue;

      if (normalizedSearch) {
        const titleMatch = (product.title || '').toLowerCase().includes(normalizedSearch);
        const siteMatch = (product.site || '').toLowerCase().includes(normalizedSearch);
        const urlMatch = (product.url || '').toLowerCase().includes(normalizedSearch);
        if (!titleMatch && !siteMatch && !urlMatch) continue;
      }

      matchedItems.push({ alert, product });
    }

    const total = matchedItems.length;
    const totalPages = Math.ceil(total / limit) || 1;
    const paginatedItems = matchedItems.slice(offset, offset + limit);
    const data = [];

    // 3. Attach stats to paginated items
    for (const { alert, product } of paginatedItems) {
      const stats = await db.orm.public.ProductStats.where({ productId: product.id }).first();
      data.push({
        ...product,
        targetPrice: alert.targetPrice,
        lastNotifiedPrice: alert.lastNotifiedPrice ?? null,
        lastPrice: product.lastPrice !== undefined ? product.lastPrice : null,
        imageUrl: product.imageUrl || null,
        label: stats?.label || null,
      });
    }

    // 5. Return the exact standardized format requested
    return res.json({ 
      data, 
      page, 
      limit, 
      total,
      totalPages
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ error: 'Invalid pagination parameters', details: error.errors });
    }
    console.error('Error fetching products:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function getProductHistory(req, res) {
	const numericId = Number.parseInt(req.params.id, 10);
	if (Number.isNaN(numericId)) return res.status(400).json({ error: 'Invalid product id' });

	try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const product = await db.orm.public.Product.where({ id: numericId }).first();
		if (!product) return res.status(404).json({ error: 'Product not found' });

    const range = req.query.range || 'all';
    const history = await priceService.getHistory(numericId, range);

		return res.json({ product, history });
	} catch (error) {
		console.error('Error fetching price history:', error);
		return res.status(500).json({ error: 'Internal server error' });
	}
}

async function updateProductSchedule(req, res) {
	const numericId = Number.parseInt(req.params.id, 10);
	if (Number.isNaN(numericId)) return res.status(400).json({ error: 'Invalid product id' });

	try {
		const userId = req.user.id || req.user.userId;
    const alert = await db.orm.public.PriceAlert.where({ userId, productId: numericId }).first();
    const product = alert
      ? await db.orm.public.Product.where({ id: numericId }).first()
      : null;
		if (!product) return res.status(404).json({ error: 'Product not found' });

		const updates = {};
		if (req.body.active !== undefined) updates.active = req.body.active;
		if (req.body.checkInterval !== undefined) updates.checkInterval = Number.parseInt(req.body.checkInterval, 10);
		if (updates.active === true) updates.nextCheckAt = new Date().toISOString();

		const updatedProduct = await db.orm.public.Product.where({ id: numericId }).update(updates);
		return res.json({ message: 'Product schedule updated', product: updatedProduct });
	} catch (error) {
		console.error('Error updating product schedule:', error);
		return res.status(500).json({ error: 'Internal server error' });
	}
}




async function getAlternatives(req, res) {
  const numericId = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(numericId)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }

  try {
    let matches = await db.orm.public.ProductMatch.where({ productId: numericId }).all();
    if (!matches.length) {
      await matchProductAcrossPlatforms(numericId);
      matches = await db.orm.public.ProductMatch.where({ productId: numericId }).all();
    }

    const alternatives = [];

    for (const match of matches) {
      const altProduct = await db.orm.public.Product.where({ id: match.matchedProductId }).first();
      if (altProduct) {
        alternatives.push({
          productId: altProduct.id,
          title: altProduct.title,
          site: altProduct.site,
          url: altProduct.url,
          price: altProduct.lastPrice ?? null,
          imageUrl: altProduct.imageUrl ?? null,
          confidenceScore: match.confidenceScore,
        });
      }
    }

    alternatives.sort((a, b) => b.confidenceScore - a.confidenceScore);
    return res.json({ productId: numericId, alternatives });
  } catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function sendTestEmail(req, res) {
	try {
		await notificationService.sendTestEmail();
		return res.json({ message: 'Test email sent successfully' });
	} catch (error) {
		console.error('Failed to send test email:', error);
		return res.status(500).json({ error: error.message });
	}
}

async function deleteProduct(req, res) {
    const numericId = Number.parseInt(req.params.id, 10);
    if (Number.isNaN(numericId)) return res.status(400).json({ error: 'Invalid product id' });

    try {
        const userId = req.user?.id || req.user?.userId;

        // 1. Delete the user's specific PriceAlert
        const deleted = await db.orm.public.PriceAlert.where({
            userId,
            productId: numericId,
        }).delete();
        
        if (!deleted) {
            return res.status(404).json({ error: 'Product alert not found or unauthorized' });
        }

        // 2. Check if any other users are still tracking this exact product
        const remainingAlerts = await db.orm.public.PriceAlert.where({ productId: numericId }).all();

        // 3. If nobody else is tracking it, delete the actual Product row to save DB space
        if (remainingAlerts.length === 0) {
            await db.orm.public.Product.where({ id: numericId }).delete();
            console.log(`[Cleanup] Deleted orphaned product ID: ${numericId}`);
        }

        return res.json({ message: 'Product deleted successfully' });
    } catch (error) {
        console.error('Error deleting product:', error);
        return res.status(500).json({ error: 'Internal server error' });
    }
}

async function getAllProducts(req, res) {
  try {
    const products = await db.orm.public.Product.all();
    res.json(products);
  } catch (error) {
    logger.error({ err: error }, 'Failed to fetch products');
    res.status(500).json({ error: 'Internal server error' });
  }
}




async function getProduct(req, res) {
  try {
    const productId = parseInt(req.params.id, 10);
    if (Number.isNaN(productId)) {
      return res.status(400).json({ error: 'Invalid product id' });
    }

    const product = await db.orm.public.Product.where({ id: productId }).first();

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const userId = req.user?.id || req.user?.userId;
    const alert = userId
      ? await db.orm.public.PriceAlert.where({ userId, productId }).first()
      : null;

    res.json({
      ...product,
      isTracking: Boolean(alert),
      targetPrice: alert?.targetPrice ?? null,
      lastNotifiedPrice: alert?.lastNotifiedPrice ?? null,
    });
  } catch (error) {
    logger.error({ err: error, productId: req.params.id }, 'Failed to fetch product');
    res.status(500).json({ error: 'Internal server error' });
  }
}

async function updateProduct(req, res) {
  const productId = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(productId)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }

  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const alert = await db.orm.public.PriceAlert.where({ userId, productId }).first();
    if (!alert) {
      return res.status(404).json({ error: 'Product alert not found or unauthorized' });
    }

    const product = await db.orm.public.Product.where({ id: productId }).first();
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const { checkInterval, targetPrice } = req.body;
    let updatedProduct = product;
    let updatedTargetPrice = alert.targetPrice;

    if (checkInterval !== undefined) {
      const parsedInterval = Number.parseInt(checkInterval, 10);
      if (Number.isNaN(parsedInterval) || parsedInterval < 60 || parsedInterval > 10080) {
        return res.status(400).json({ error: 'Check interval must be between 60 and 10080 minutes' });
      }
      updatedProduct = await db.orm.public.Product.where({ id: productId }).update({
        checkInterval: parsedInterval,
      });
    }

    if (targetPrice !== undefined) {
      const parsedTarget = Number(targetPrice);
      if (Number.isNaN(parsedTarget) || parsedTarget <= 0) {
        return res.status(400).json({ error: 'Target price must be a positive number' });
      }
      const updatedAlert = await db.orm.public.PriceAlert.where({ userId, productId }).update({
        targetPrice: parsedTarget,
      });
      updatedTargetPrice = updatedAlert?.targetPrice ?? parsedTarget;
    }

    return res.json({
      message: 'Product updated',
      product: {
        ...updatedProduct,
        targetPrice: updatedTargetPrice,
      },
    });
  } catch (error) {
    logger.error({ err: error.message, productId: req.params.id }, 'Failed to update product');
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function rearmProductAlert(req, res) {
  const productId = Number.parseInt(req.params.id, 10);
  if (Number.isNaN(productId)) {
    return res.status(400).json({ error: 'Invalid product id' });
  }

  try {
    const userId = req.user?.id || req.user?.userId;
    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized' });
    }

    const alert = await db.orm.public.PriceAlert.where({ userId, productId }).first();
    if (!alert) {
      return res.status(404).json({ error: 'Product alert not found or unauthorized' });
    }

    await db.orm.public.PriceAlert.where({ userId, productId }).update({
      lastNotifiedPrice: null,
    });

    return res.json({
      message: 'Alert re-armed successfully',
      productId,
      lastNotifiedPrice: null,
    });
  } catch (error) {
    logger.error({ err: error.message, productId }, 'Failed to re-arm alert');
    return res.status(500).json({ error: 'Internal server error' });
  }
}

async function refreshProductPrice(req, res) {
  try {
    const productId = parseInt(req.params.id, 10);
    const userId = req.user?.id || req.user?.userId;

    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    // 1. Confirm the user actually has an alert for this product
    const alert = await db.orm.public.PriceAlert.where({ userId, productId }).first();
    if (!alert) {
      return res.status(404).json({ error: 'Product alert not found or unauthorized' });
    }

    // 2. Enqueue the check-price job with a 5-minute debounce
    await boss.send('check-price', 
      { productId }, 
      { 
        singletonKey: `refresh-${productId}`, 
        singletonSeconds: 300 
      }
    );

    res.json({ message: 'Price refresh queued successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
}

async function updateShareSettings(req, res) {
  return shareProduct(req, res);
}

async function shareProduct(req, res) {
  try {
    const productId = parseInt(req.params.id, 10);
    if (isNaN(productId)) return res.status(400).json({ error: 'Invalid product id' });

    const userId = req.user?.id || req.user?.userId;
    if (!userId) return res.status(401).json({ error: 'Unauthorized' });

    const alert = await db.orm.public.PriceAlert.where({ userId, productId }).first();
    if (!alert) {
      return res.status(404).json({ error: 'Product not found or unauthorized' });
    }

    const product = await db.orm.public.Product.where({ id: productId }).first();
    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const isPublic = Boolean(req.body.isPublic);
    let slug = product.shareSlug;
    if (isPublic && !slug) {
      slug = crypto.randomBytes(6).toString('hex');
    }

    const updatePayload = {
      isPublic,
      shareSlug: isPublic ? slug : product.shareSlug,
    };

    await db.orm.public.Product.where({ id: productId }).update(updatePayload);

    return res.json({
      message: 'Share status updated',
      isPublic,
      shareSlug: isPublic ? slug : product.shareSlug,
      publicUrl: isPublic ? `/api/public/products/${slug}` : null,
    });
  } catch (error) {
    if (error.code === '23505' || (error.message && error.message.includes('Unique constraint failed'))) {
      return res.status(400).json({ error: 'That share slug is already in use.' });
    }
    return res.status(500).json({ error: error.message });
  }
}

async function getPublicProduct(req, res) {
  try {
    const { slug } = req.params;
    let product = await db.orm.public.Product.where({ shareSlug: slug }).first();
    if (!product && !isNaN(slug)) {
      product = await db.orm.public.Product.where({ id: Number(slug) }).first();
    }

    if (!product) {
      return res.status(404).json({ error: 'Public product not found or link expired' });
    }

    const history = await db.orm.public.PriceSnapshot
      .where({ productId: product.id })
      .orderBy([(s) => s.scrapedAt.asc()])
      .all();

    return res.json({
      title: product.title || 'Unknown Product',
      url: product.url,
      site: product.site,
      currency: product.currency,
      imageUrl: product.imageUrl || null,
      lastPrice: product.lastPrice || null,
      lastCheckedAt: product.lastCheckedAt || null,
      history,
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
}

module.exports = {
  createProduct,
  getProducts,
  getProductHistory,
  updateProductSchedule,
  sendTestEmail,
  getProduct,
  deleteProduct,
  getAlternatives,
  updateProduct,
  refreshProductPrice,
  rearmProductAlert,
  updateShareSettings,
  shareProduct,
  getPublicProduct,
};
