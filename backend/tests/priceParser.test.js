const { cleanPriceString } = require('../src/scrapers/priceParser');

describe('Price Parser Logic', () => {
  test('parses standard Indian Rupee formats', () => {
    expect(cleanPriceString('₹1,299')).toBe(1299);
    expect(cleanPriceString('₹1,29,900.50')).toBe(129900.5);
    expect(cleanPriceString('Rs. 499')).toBe(499);
  });

  test('handles missing or malformed strings safely', () => {
    expect(cleanPriceString('Currently unavailable')).toBeNull();
    expect(cleanPriceString('')).toBeNull();
    expect(cleanPriceString(null)).toBeNull();
  });
});