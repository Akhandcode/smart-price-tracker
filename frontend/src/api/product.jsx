import client from './client';

// GET /api/products?page=1&limit=20&search=
export const getProducts = async ({ page = 1, limit = 20, search = '' } = {}) => {
  const params = { page, limit };
  if (search && search.trim()) {
    params.search = search.trim();
  }
  const res = await client.get('/api/products', { params });
  return res.data; // { data: [...], page, limit, total, totalPages }
};

// GET /api/products/:id
export const getProductById = async (id) => {
  const res = await client.get(`/api/products/${id}`);
  return res.data;
};

// POST /api/products
export const createProduct = async ({ url, targetPrice, checkInterval }) => {
  const payload = { url, targetPrice };
  if (checkInterval) {
    payload.checkInterval = Number(checkInterval);
  }
  const res = await client.post('/api/products', payload);
  return res.data; // { message, product: { id, url }, jobId }
};

// PATCH /api/products/:id
export const updateProduct = async (id, { targetPrice, checkInterval }) => {
  const res = await client.patch(`/api/products/${id}`, {
    ...(targetPrice !== undefined ? { targetPrice } : {}),
    ...(checkInterval !== undefined ? { checkInterval } : {}),
  });
  return res.data;
};

// PATCH /api/products/:id/share
export const shareProduct = async (id, { isPublic }) => {
  const res = await client.patch(`/api/products/${id}/share`, { isPublic });
  return res.data; // { message, isPublic, shareSlug, publicUrl }
};

// PATCH /api/products/:id/schedule
export const updateProductSchedule = async (id, { active, checkInterval }) => {
  const res = await client.patch(`/api/products/${id}/schedule`, {
    active,
    checkInterval,
  });
  return res.data; // { message, product }
};

// DELETE /api/products/:id
export const deleteProduct = async (id) => {
  const res = await client.delete(`/api/products/${id}`);
  return res.data; // { message }
};

// GET /api/products/:id/history?range=30d
export const getProductHistory = async (id, range = '30d') => {
  const res = await client.get(`/api/products/${id}/history`, {
    params: { range },
  });
  return res.data; // { product, history: [{ id, productId, price, scrapedAt }] }
};

// GET /api/products/:id/insight
export const getProductInsight = async (id) => {
  const res = await client.get(`/api/products/${id}/insight`);
  return res.data; // { productId, url, currentPrice, insights: {...} }
};

// GET /api/products/:id/alternatives
export const getProductAlternatives = async (id) => {
  const res = await client.get(`/api/products/${id}/alternatives`);
  return res.data; // { productId, alternatives: [...] }
};

// POST /api/products/:id/refresh
export const refreshProduct = async (id) => {
  const res = await client.post(`/api/products/${id}/refresh`);
  return res.data;
};

// POST /api/products/:id/rearm
export const rearmProductAlert = async (id) => {
  const res = await client.post(`/api/products/${id}/rearm`);
  return res.data;
};

export const getSavingsReport = async () => {
  const res = await client.get('/api/users/me/savings-report');
  return res.data;
};


export const getPublicProductBySlug = async (slug) => {
  const res = await client.get(`/api/public/products/${slug}`);
  return res.data;
};