const fs = require('fs');

const randomDelay = (min, max) => new Promise(resolve => setTimeout(resolve, Math.floor(Math.random() * (max - min + 1) + min)));

async function extractPrice(page, url) {
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await randomDelay(1500, 3500);

  const pageTitle = (await page.title()).toLowerCase();
  if (pageTitle.includes('just a moment') || pageTitle.includes('verify')) {
    const error = new Error('BLOCKED_BY_CAPTCHA');
    error.code = 'BLOCKED_BY_CAPTCHA';
    throw error;
  }

  // DESTRUCTURE the productTitle here
  const { priceText,isE002Blocked, isUnavailable, hasCaptchaMarker, productTitle,imageUrl } = await page.evaluate(() => {
    let extractedPrice = null;
    let unavailable = false;

    const mainImg = document.querySelector('img._396cs4, img._2r_T1I, img[class*="DByuf4"], img[src*="image"]');
    const imageUrl = 
      mainImg?.src || 
      document.querySelector('meta[property="og:image"]')?.content || 
      null;

    // Grab the title using standard Flipkart class targets
    const title = document.querySelector('.VU-Tz5, .B_NuCI, h1')?.innerText?.trim();

    // 1. Check for Out of Stock
    const buttons = Array.from(document.querySelectorAll('button, div, span'));
    for (const el of buttons) {
      const text = el.innerText ? el.innerText.toLowerCase() : '';
      if (text === 'sold out' || text === 'currently unavailable') {
        unavailable = true;
        break;
      }
    }

    // 2. Extract Price
   if (!unavailable) {
      const selectors = [
        'div.Nx9bqj.CxhGGd', 
        'div._30jeq3._16Jk6d', 
        '.Uqajif',
        'div[class*="Nx9bqj"]',
        'div[class*="price"]'
      ];

      for (const sel of selectors) {
        const el = document.querySelector(sel);
        if (el && el.innerText.includes('₹')) {
          extractedPrice = el.innerText;
          break;
        }
      }

      // ULTIMATE FALLBACK: Scan all divs for the Rupee symbol if classes fail
      if (!extractedPrice) {
        const allDivs = Array.from(document.querySelectorAll('div, span'));
        for (const element of allDivs) {
          const text = element.innerText ? element.innerText.trim() : '';
          if (text.startsWith('₹') && text.length > 1 && text.length < 15) {
            extractedPrice = text;
            break;
          }
        }
      }

      // Checkout button fallback
      if (!extractedPrice) {
        for (const btn of buttons) {
          if (btn.innerText && btn.innerText.includes('Buy now at ₹')) {
            extractedPrice = btn.innerText.replace(/Buy now at/i, '').trim();
            break;
          }
        }
      }
    }

    // 3. Deep CAPTCHA check
    const pageText = document.body.innerText.toLowerCase();
    const captchaText = /captcha|verify you are human|robot check/i.test(pageText);
    const isE002Blocked = pageText.includes('something went wrong') && pageText.includes('e002');

    // RETURN the title along with the rest of the data
    return { priceText: extractedPrice, isUnavailable: unavailable, hasCaptchaMarker: captchaText,isE002Blocked, productTitle: title, imageUrl };
  });

  if (hasCaptchaMarker) {
    const error = new Error('BLOCKED_BY_CAPTCHA');
    error.code = 'BLOCKED_BY_CAPTCHA';
    throw error;
  }

  if (isE002Blocked) {
  const error = new Error('BLOCKED_E002');
  error.code = 'BLOCKED_E002';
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
      await page.screenshot({ path: `debug/scraper-errors/flipkart-${Date.now()}.png` });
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
  const pid = u.searchParams.get('pid');
  const productPath = /\/p\/[^/]+\/?$/.test(u.pathname);
  if (!pid && !productPath) {
    throw new Error('Could not find Flipkart product ID in URL. Please provide a full product link, not a short link (like dl.flipkart.com).');
  }
  if (!pid) return `https://www.flipkart.com${u.pathname}`;
  return `https://www.flipkart.com${u.pathname}?pid=${pid}`;
}

module.exports = { id: 'flipkart',
  hosts: ['flipkart.com'],
  extractPrice,
  canonicalizeUrl,};