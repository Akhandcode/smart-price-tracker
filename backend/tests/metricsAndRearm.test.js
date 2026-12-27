const mockUpdate = jest.fn();
const mockPriceAlertWhere = jest.fn();
const mockScrapeAttemptCreate = jest.fn();
const mockProductWhere = jest.fn();
const mockProductUpdate = jest.fn();
const mockProductStatsWhere = jest.fn();
const mockProductMatchWhere = jest.fn();
const mockPoolQuery = jest.fn();

jest.mock('../src/config/db', () => ({
  orm: {
    public: {
      PriceAlert: {
        where: (...args) => mockPriceAlertWhere(...args),
      },
      ScrapeAttempt: {
        create: (...args) => mockScrapeAttemptCreate(...args),
      },
      Product: {
        where: (...args) => mockProductWhere(...args),
      },
      ProductStats: {
        where: (...args) => mockProductStatsWhere(...args),
      },
      ProductMatch: {
        where: (...args) => mockProductMatchWhere(...args),
      },
    },
  },
  pool: {
    query: (...args) => mockPoolQuery(...args),
  },
}));

jest.mock('../src/jobs/queue', () => ({
  boss: { send: jest.fn() },
}));

const mockExtractPrice = jest.fn();
jest.mock('../src/scrapers', () => ({
  getScraper: jest.fn(() => ({
    id: 'amazon',
    hosts: ['amazon.in', 'amazon.com'],
    extractPrice: (...args) => mockExtractPrice(...args),
  })),
}));

const mockPage = {
  setViewport: jest.fn(),
  setUserAgent: jest.fn(),
  setRequestInterception: jest.fn(),
  on: jest.fn(),
  isClosed: jest.fn(() => false),
  close: jest.fn(),
};
const mockBrowser = {
  connected: true,
  newPage: jest.fn(async () => mockPage),
  on: jest.fn(),
  close: jest.fn(),
};
jest.mock('puppeteer-extra', () => ({
  use: jest.fn(),
  launch: jest.fn(async () => mockBrowser),
}));
jest.mock('puppeteer-extra-plugin-stealth', () => jest.fn(() => ({})));

jest.mock('../src/services/price', () => ({
  recordPrice: jest.fn(async () => {}),
  markFailed: jest.fn(async () => 'failed'),
  getHistory: jest.fn(async () => []),
}));

jest.mock('../src/config/env', () => ({
  proxies: [],
}));

const { rearmProductAlert, getProducts, updateProduct, getAlternatives, getProductHistory } = require('../src/controllers/product');
const { getScraperHealth } = require('../src/controllers/stats');
const { processProduct } = require('../src/jobs/checkPrice');
const priceService = require('../src/services/price');

function makeRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

describe('rearmProductAlert controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('resets lastNotifiedPrice to null for owner', async () => {
    mockPriceAlertWhere.mockImplementation(({ userId, productId }) => ({
      first: async () => (userId === 10 && productId === 42 ? { userId, productId, lastNotifiedPrice: 999 } : null),
      update: mockUpdate.mockResolvedValue({ userId, productId, lastNotifiedPrice: null }),
    }));

    const req = { params: { id: '42' }, user: { id: 10 } };
    const res = makeRes();

    await rearmProductAlert(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body).toEqual({
      message: 'Alert re-armed successfully',
      productId: 42,
      lastNotifiedPrice: null,
    });
    expect(mockUpdate).toHaveBeenCalledWith({ lastNotifiedPrice: null });
  });

  test('returns 404 when caller does not own an alert for the product', async () => {
    mockPriceAlertWhere.mockImplementation(() => ({
      first: async () => null,
      update: mockUpdate,
    }));

    const req = { params: { id: '42' }, user: { id: 99 } };
    const res = makeRes();

    await rearmProductAlert(req, res);

    expect(res.statusCode).toBe(404);
    expect(mockUpdate).not.toHaveBeenCalled();
  });

  test('returns 400 for non-numeric product id', async () => {
    const req = { params: { id: 'abc' }, user: { id: 10 } };
    const res = makeRes();

    await rearmProductAlert(req, res);

    expect(res.statusCode).toBe(400);
  });
});

describe('getScraperHealth controller', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('aggregates site success rate and outcome breakdown', async () => {
    mockPoolQuery.mockResolvedValue({
      rows: [
        { site: 'amazon', outcome: 'SUCCESS', count: 8, avgDurationMs: 2500 },
        { site: 'amazon', outcome: 'CAPTCHA', count: 2, avgDurationMs: 1200 },
        { site: 'flipkart', outcome: 'SUCCESS', count: 5, avgDurationMs: 3000 },
      ],
    });

    const req = { query: { days: '7' } };
    const res = makeRes();

    await getScraperHealth(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.windowDays).toBe(7);
    expect(res.body.overall).toEqual({
      total: 15,
      success: 13,
      successRate: 86.67,
      outcomes: {
        SUCCESS: 13,
        CAPTCHA: 2,
      },
    });
    expect(res.body.bySite.amazon.successRate).toBe(80);
    expect(res.body.bySite.flipkart.successRate).toBe(100);
  });
});

describe('checkPrice processProduct scrape attempt logging', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockProductWhere.mockReturnValue({ update: mockProductUpdate });
  });

  test('scrapes once and persists ScrapeAttempt without failing when logging throws', async () => {
    mockExtractPrice.mockResolvedValue({
      price: 1999,
      title: 'Test Product',
      imageUrl: 'https://example.com/img.png',
    });
    mockScrapeAttemptCreate.mockRejectedValue(new Error('DB write hiccup'));

    const boss = { send: jest.fn(async () => {}) };
    const product = { id: 7, url: 'https://www.amazon.in/dp/B000000001', active: true, checkInterval: 360 };

    await processProduct(product, 'job-1', boss);

    expect(mockExtractPrice).toHaveBeenCalledTimes(1);
    expect(mockScrapeAttemptCreate).toHaveBeenCalledTimes(1);
    expect(mockScrapeAttemptCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        productId: 7,
        site: 'amazon',
        outcome: 'SUCCESS',
        attempt: 1,
      })
    );
    expect(priceService.recordPrice).toHaveBeenCalledWith(
      7,
      1999,
      'Test Product',
      'https://example.com/img.png'
    );
  });
});

describe('product controller unused property fixes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('getProducts filters by search query across title and site', async () => {
    mockPriceAlertWhere.mockReturnValue({
      all: async () => [
        { userId: 10, productId: 1, targetPrice: 20000 },
        { userId: 10, productId: 2, targetPrice: 50000 },
      ],
    });
    mockProductWhere.mockImplementation(({ id }) => ({
      first: async () =>
        id === 1
          ? { id: 1, title: 'Sony Headphones', site: 'amazon', url: 'https://www.amazon.in/dp/B000000001', lastPrice: 22000 }
          : { id: 2, title: 'Apple iPhone', site: 'flipkart', url: 'https://www.flipkart.com/iphone/p/itm1', lastPrice: 55000 },
    }));
    mockProductStatsWhere.mockReturnValue({ first: async () => ({ label: 'WAIT' }) });

    const req = { user: { id: 10 }, query: { search: 'sony' } };
    const res = makeRes();

    await getProducts(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.total).toBe(1);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].title).toBe('Sony Headphones');
  });

  test('updateProduct updates targetPrice on caller PriceAlert row', async () => {
    const alertUpdate = jest.fn().mockResolvedValue({ userId: 10, productId: 42, targetPrice: 1500 });
    mockPriceAlertWhere.mockReturnValue({
      first: async () => ({ userId: 10, productId: 42, targetPrice: 2000 }),
      update: alertUpdate,
    });
    mockProductWhere.mockReturnValue({
      first: async () => ({ id: 42, checkInterval: 360 }),
      update: mockProductUpdate,
    });

    const req = { params: { id: '42' }, user: { id: 10 }, body: { targetPrice: 1500 } };
    const res = makeRes();

    await updateProduct(req, res);

    expect(res.statusCode).toBe(200);
    expect(alertUpdate).toHaveBeenCalledWith({ targetPrice: 1500 });
    expect(res.body.product.targetPrice).toBe(1500);
  });

  test('getAlternatives includes lastPrice as price', async () => {
    mockProductMatchWhere.mockReturnValue({
      all: async () => [{ productId: 1, matchedProductId: 2, confidenceScore: 0.88 }],
    });
    mockProductWhere.mockReturnValue({
      first: async () => ({ id: 2, title: 'Matched Item', site: 'flipkart', url: 'https://www.flipkart.com/p/1', lastPrice: 1999, imageUrl: null }),
    });

    const req = { params: { id: '1' } };
    const res = makeRes();

    await getAlternatives(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.alternatives[0]).toMatchObject({
      productId: 2,
      price: 1999,
      confidenceScore: 0.88,
    });
  });

  test('getProductHistory returns history for any authenticated user viewing a trending product', async () => {
    mockProductWhere.mockReturnValue({
      first: async () => ({ id: 48, title: 'boAt Airdopes', lastPrice: 1799 }),
    });
    priceService.getHistory.mockResolvedValue([
      { id: 1, productId: 48, price: 1999, scrapedAt: '2026-12-08T10:00:00Z' },
      { id: 2, productId: 48, price: 1799, scrapedAt: '2026-12-09T10:00:00Z' },
    ]);

    const req = { params: { id: '48' }, user: { id: 99 }, query: { range: '7d' } };
    const res = makeRes();

    await getProductHistory(req, res);

    expect(res.statusCode).toBe(200);
    expect(res.body.history).toHaveLength(2);
    expect(priceService.getHistory).toHaveBeenCalledWith(48, '7d');
  });
});
