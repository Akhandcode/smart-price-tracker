const { getScraper, getAllowedHosts } = require('../scrapers');

function canonicalizeProductUrl(rawUrl) {
  const u = new URL(rawUrl);
  const scraper = getScraper(rawUrl);

  if (!scraper || typeof scraper.canonicalizeUrl !== 'function') {
    throw new Error(`Unsupported site. Supported hosts: ${getAllowedHosts().join(', ')}.`);
  }

  return scraper.canonicalizeUrl(u);
}

module.exports = { canonicalizeProductUrl };