const ip = require('ip');
const dns = require('dns').promises;
const { assertPublicHttpUrl } = require('../utils/urlSafety');
const { getAllowedHosts } = require('../scrapers');

async function ssrfGuard(req, res, next) {
  const targetUrl = req.body.url;
  
  // If there's no URL in the body, skip to the next middleware (let the controller handle validation)
  if (!targetUrl) return next();

  try {
    const parsedUrl = new URL(targetUrl);
    const hostname = parsedUrl.hostname;

    // 1. Block obvious loopback addresses
    if (['localhost', '127.0.0.1', '0.0.0.0'].includes(hostname)) {
      return res.status(400).json({ error: 'Invalid URL: Localhost targets are forbidden.' });
    }

    // 2. Resolve the hostname to an IP and block private/internal network ranges
    const addresses = await dns.resolve(hostname);
    for (const address of addresses) {
      if (ip.isPrivate(address)) {
        return res.status(400).json({ error: 'Invalid URL: Private IP ranges are forbidden.' });
      }
    }
    await assertPublicHttpUrl(targetUrl, { allowedHosts: getAllowedHosts() });
    next();
  } catch (error) {
    return res.status(400).json({ error: 'Invalid or unresolvable URL.' });
  }
}

module.exports = ssrfGuard;