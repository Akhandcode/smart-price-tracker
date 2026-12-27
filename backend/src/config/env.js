const dotenv = require('dotenv');
dotenv.config();

function parseProxyList() {
  const rawList = [];

  if (process.env.PROXY_ROTATION_URLS) {
    rawList.push(
      ...process.env.PROXY_ROTATION_URLS.split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
  } else if (process.env.PROXY_URL) {
    rawList.push(process.env.PROXY_URL.trim());
  }

  return rawList.map((raw) => {
    const u = new URL(raw); // throws on invalid URL
    return {
      server: u.host, // host:port
      username: u.username ? decodeURIComponent(u.username) : null,
      password: u.password ? decodeURIComponent(u.password) : null,
      redacted: `${u.protocol}//${u.host}`, // safe for logs
    };
  });
}


function validateEnv() {
  const errors = [];

  if (!process.env.DATABASE_URL) {
    errors.push('DATABASE_URL is missing');
  }

  if (!process.env.JWT_SECRET) {
    errors.push('JWT_SECRET is missing');
  } else if (process.env.JWT_SECRET.length < 32) {
    errors.push('JWT_SECRET must be at least 32 characters long');
  }

  if (process.env.NODE_ENV === 'production' && !process.env.CORS_ORIGINS) {
    errors.push('CORS_ORIGINS is required in production');
  }

  try {
    parseProxyList();
  } catch {
    errors.push('PROXY_URL or PROXY_ROTATION_URLS contains an invalid URL');
  }

  if (errors.length > 0) {
    console.error('❌ Environment validation failed:');
    errors.forEach((err) => console.error(`   - ${err}`));
    process.exit(1);
  }
}

validateEnv();

const ANOMALY_SERVICE_URL =
  process.env.ANOMALY_SERVICE_URL || "http://localhost:8001";

module.exports = {
  env: process.env.NODE_ENV || 'development',
  port: process.env.PORT || 5000,
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  proxies: parseProxyList(),
  ANOMALY_SERVICE_URL,
  
};

