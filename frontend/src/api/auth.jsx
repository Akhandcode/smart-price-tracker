import client from './client';

export const register = async (email, password) => {
  const res = await client.post('/api/auth/register', { email, password });
  return res.data;
};

export const login = async (email, password) => {
  const res = await client.post('/api/auth/login', { email, password });
  return res.data;
};

export const getMe = async () => {
  const res = await client.get('/api/auth/me');
  return res.data;
};

export const changePassword = async ({ currentPassword, newPassword }) => {
  const res = await client.post('/api/auth/change-password', {
    currentPassword,
    newPassword,
  });
  return res.data;
};

export const deleteAccount = async ({ password }) => {
  const res = await client.delete('/api/auth/me', {
    data: { password },
  });
  return res.data;
};