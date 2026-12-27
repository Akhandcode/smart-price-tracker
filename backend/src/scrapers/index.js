const amazon = require('./amazon');
const flipkart = require('./flipkart');

const SCRAPERS = [amazon, flipkart];

function matchesHost(hostname, allowedHost) {
  const normalized = hostname.toLowerCase();
  return normalized === allowedHost || normalized.endsWith(`.${allowedHost}`);
}

function getScraper(rawUrl) {
  let hostname;
  try {
    hostname = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    return null;
  }
  return SCRAPERS.find((scraper) =>
    scraper.hosts.some((host) => matchesHost(hostname, host))
  ) || null;
}

function getAllowedHosts() {
  return SCRAPERS.flatMap((scraper) => scraper.hosts);
}

function isAllowedHost(hostname) {
  if (!hostname) return false;
  return SCRAPERS.some((scraper) =>
    scraper.hosts.some((host) => matchesHost(hostname, host))
  );
}

module.exports = {
  SCRAPERS,
  getScraper,
  getAllowedHosts,
  isAllowedHost,
};