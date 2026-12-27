const dns = require('dns').promises;
const net = require('net');

function isPrivateIPv4(ip) {
  const [a, b] = ip.split('.').map(Number);
  return a === 0 || a === 10 || a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127);
}

function isPrivateIp(ip) {
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  const v = ip.toLowerCase();
  if (v === '::1' || v === '::') return true;
  if (/^(fc|fd|fe80)/.test(v)) return true;
  if (v.startsWith('::ffff:') && v.includes('.')) return isPrivateIPv4(v.slice(7));
  return false;
}

async function assertPublicHttpUrl(rawUrl, { allowedHosts } = {}) {
  let u;
  try { 
    u = new URL(rawUrl); 
  } catch { 
    throw new Error('Invalid URL'); 
  }
  
  if (!['http:', 'https:'].includes(u.protocol)) {
    throw new Error('Only http/https allowed');
  }
  
  const host = u.hostname.toLowerCase();
  if (allowedHosts && !allowedHosts.some(h => host === h || host.endsWith('.' + h))) {
    throw new Error('Host not supported');
  }
  
  const addrs = await dns.lookup(host, { all: true });
  if (addrs.some(a => isPrivateIp(a.address))) {
    throw new Error('Private address blocked');
  }
  
  return u;
}

module.exports = { assertPublicHttpUrl, isPrivateIp };