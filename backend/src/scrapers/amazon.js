const fs = require('fs');

// Helper for respectful, human-like random delays
const randomDelay = (min, max) => new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * (max - min + 1) + min)));

async function extractPrice(page, url) {
  // Load page and apply randomized jitter (1.5 to 3.5 seconds)
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await randomDelay(1500, 3500); 
  
  const pageTitle = (await page.title()).toLowerCase();
  if (pageTitle.includes('robot check') || pageTitle.includes('captcha') || pageTitle.includes('api exception')) {
    const error = new Error('BLOCKED_BY_CAPTCHA');
    error.code = 'BLOCKED_BY_CAPTCHA';
    throw error;
  }

  // DESTRUCTURE the productTitle here
  const { priceText, isUnavailable, hasCaptchaMarker, productTitle,imageUrl } = await page.evaluate(() => {
    let extractedPrice = null;
    let unavailable = false;

    const landingImg = document.querySelector('#landingImage');
    const imageUrl = 
      landingImg?.getAttribute('data-old-hires') ||
      landingImg?.getAttribute('src') ||
      document.querySelector('meta[property="og:image"]')?.content ||
      null;

    // Grab the title
    const title = document.querySelector('#productTitle')?.innerText?.trim();
    
    // 1. Check for Out of Stock
    const availabilityNode = document.querySelector('#availability span');
    if (availabilityNode && availabilityNode.innerText.toLowerCase().includes('currently unavailable')) {
      unavailable = true;
    }

    // 2. Extract Price using modern Amazon selectors
    const priceSelectors = [
      '#corePriceDisplay_desktop_feature_div .a-price-whole',
      '#corePrice_feature_div .a-price-whole',
      '.a-price-whole',
      '.a-price .a-offscreen',
      '#priceblock_ourprice',
      '#priceblock_dealprice',
      '.a-color-price'
    ];

    for (const selector of priceSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.innerText || element.textContent;
        if (text && text.trim().length > 0) {
          extractedPrice = text;
          break; 
        }
      }
    }
    
    // 3. Deep CAPTCHA check
    const captchaText = /captcha|robot check|enter the characters you see/i.test(document.body.innerText);

    // RETURN the title along with the rest of the data
    return { priceText: extractedPrice, isUnavailable: unavailable, hasCaptchaMarker: captchaText, productTitle: title, imageUrl };
  });

  if (hasCaptchaMarker) {
    const error = new Error('BLOCKED_BY_CAPTCHA');
    error.code = 'BLOCKED_BY_CAPTCHA';
    throw error;
  }

  if (isUnavailable) {
    const error = new Error('PRODUCT_UNAVAILABLE');
    error.code = 'PRODUCT_UNAVAILABLE';
    throw error;
  }

  if (!priceText) {
    if (process.env.DEBUG_SCRAPER_SCREENSHOTS === 'true') {
      fs.mkdirSync('debug/scraper-errors', { recursive: true });
      await page.screenshot({ path: `debug/scraper-errors/amazon-${Date.now()}.png` });
    }
    const error = new Error('PRICE_ELEMENT_NOT_FOUND');
    error.code = 'PRICE_ELEMENT_NOT_FOUND';
    throw error;
  }

  // Return the new object structure expected by the worker
  return {
    price: parseInt(priceText.replace(/[^0-9]/g, ''), 10),
    title: productTitle,
    imageUrl: imageUrl || null
  };
}

function canonicalizeUrl(u) {
  const m = u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
  if (!m) {
    throw new Error('Could not find Amazon product ID in URL. Please provide a full product link, not a short link (like amzn.in).');
  }
  const host = u.hostname.toLowerCase().endsWith('amazon.com') ? 'www.amazon.com' : 'www.amazon.in';
  return `https://${host}/dp/${m[1].toUpperCase()}`;
}

module.exports = { id: 'amazon',
  hosts: ['amazon.in', 'amazon.com'],
  canonicalizeUrl,extractPrice };