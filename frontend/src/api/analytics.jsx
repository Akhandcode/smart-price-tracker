import client from './client';

// GET /api/trending?limit=20
export const getTrending = async (limit = 20) => {
  const res = await client.get('/api/trending', {
    params: { limit },
  });
  return res.data; // Array of { id, productId, dropPercent7d, computedAt, product: {...} }
};

// GET /api/users/me/savings-report
export const getSavingsReport = async () => {
  const res = await client.get('/api/users/me/savings-report');
  return res.data; // { userId, totalDealsMatched, totalSavings, breakdown: [...] }
};

// GET /api/stats/health?days=7 (admin only)
export const getScraperHealth = async (days = 7) => {
  const res = await client.get('/api/stats/health', {
    params: { days },
  });
  return res.data; // { windowDays, overall, bySite }
};