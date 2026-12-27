const PriceIntelligenceService = require('../src/services/priceIntelligence');

describe('PriceIntelligenceService', () => {
  test('calculates recent average, standard deviation, and volatility', () => {
    const now = new Date();
    const snapshots = [
      { price: 100, scrapedAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000) },
      { price: 120, scrapedAt: new Date(now.getTime() - 24 * 60 * 60 * 1000) },
      { price: 80, scrapedAt: now },
      { price: 200, scrapedAt: new Date(now.getTime() - 31 * 24 * 60 * 60 * 1000) }
    ];

    expect(PriceIntelligenceService.calculateStats(snapshots)).toMatchObject({
      avg30d: 100,
      stdDev30d: 16.33,
      lowestEver: 80,
      highestEver: 200,
      volatilityScore: 16.33,
      label: 'STRONG_BUY'
    });
  });

  test('returns HOLD rather than STRONG_BUY when only one price or zero variance exists', () => {
    const now = new Date();
    expect(
      PriceIntelligenceService.calculateStats([{ price: 292, scrapedAt: now }])
    ).toMatchObject({
      avg30d: 292,
      stdDev30d: 0,
      lowestEver: 292,
      highestEver: 292,
      label: 'HOLD',
    });

    expect(
      PriceIntelligenceService.calculateStats([
        { price: 292, scrapedAt: new Date(now.getTime() - 60000) },
        { price: 292, scrapedAt: now },
      ])
    ).toMatchObject({
      stdDev30d: 0,
      label: 'HOLD',
    });
  });

  test('returns null for empty history', () => {
    expect(PriceIntelligenceService.calculateStats([])).toBeNull();
  });
});