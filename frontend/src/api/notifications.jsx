import client from './client';

// GET /api/notifications/channels
export const getNotificationChannels = async () => {
  const res = await client.get('/api/notifications/channels');
  return res.data; // Array of channels
};

// POST /api/notifications/channels
// Body: { type, destination } where type is DISCORD, TELEGRAM, EMAIL, WEBHOOK
export const createNotificationChannel = async ({ type, destination }) => {
  const res = await client.post('/api/notifications/channels', { type, destination });
  return res.data; // Created channel object
};

// DELETE /api/notifications/channels/:id
export const deleteNotificationChannel = async (id) => {
  const res = await client.delete(`/api/notifications/channels/${id}`);
  return res.data; // { message: "Channel removed" }
};

// POST /api/notifications/channels/:id/test
export const testNotificationChannel = async (id) => {
  const res = await client.post(`/api/notifications/channels/${id}/test`);
  return res.data; // { message, channelId, type }
};