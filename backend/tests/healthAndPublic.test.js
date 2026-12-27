jest.mock('../src/config/db', () => ({
  orm: {
    public: {
      Product: {
        where: () => ({
          first: async () => null,
        }),
      },
    },
  },
}));

jest.mock('../src/jobs/queue', () => ({
  boss: {
    send: jest.fn(),
  },
}));

const request = require('supertest');
const app = require('../src/app');

describe('Health and public endpoints', () => {
  test('returns a healthy status', async () => {
    const response = await request(app).get('/health');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ status: 'ok' });
  });

  test('returns 404 for a non-existent public product slug', async () => {
    const response = await request(app).get(
      '/api/public/products/non-existent-slug-check',
    );

    expect(response.status).toBe(404);
  });

  test('protects notification channels when no auth token is provided', async () => {
    const response = await request(app).get('/api/notifications/channels');

    expect([401, 403]).toContain(response.status);
  });
});
