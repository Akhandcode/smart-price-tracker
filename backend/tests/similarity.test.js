const { diceCoefficient, tokenContainmentCoefficient } = require('../src/utils/similarity');
const { normalizeTitle } = require('../src/utils/normalizeTitle');

describe('Dice Coefficient Algorithm', () => {
  it('should score high for similar product titles after normalization', () => {
    const t1 = normalizeTitle("iPhone 15 128GB Blue");
    const t2 = normalizeTitle("Apple iPhone 15 (Blue, 128 GB)");
    const score = diceCoefficient(t1, t2);
    
    // Stripped down to "iphone 15" and "apple iphone 15"
    expect(score).toBeGreaterThan(0.6);
  });

  it('should score low for completely unrelated titles', () => {
    const t1 = normalizeTitle("Samsung Galaxy S24 Ultra");
    const t2 = normalizeTitle("Sony PlayStation 5 Console");
    const score = diceCoefficient(t1, t2);
    
    expect(score).toBeLessThan(0.4);
  });

  it('should return 1 for identical normalized strings', () => {
    expect(diceCoefficient("test product", "test product")).toBe(1);
  });

  it('matches a short product title contained in a longer listing title', () => {
    const amazonTitle = normalizeTitle('Samsung Galaxy Z Fold7 5G Mobile with Galaxy AI (Blue Shadow, 12GB RAM, 256GB Storage), Ultra Sleek Design with 200MP Camera, Ultra-Smooth Gaming with Powerful Snapdragon 8 Elite, Google Gemini');
    const flipkartTitle = normalizeTitle('Samsung Galaxy Z Fold7 5G (Jetblack, 256 GB) (12 GB RAM)');

    expect(tokenContainmentCoefficient(amazonTitle, flipkartTitle)).toBeGreaterThanOrEqual(0.75);
  });

  it('does not match titles that only share a generic brand and category', () => {
    const foldTitle = normalizeTitle('Samsung Galaxy Z Fold7 5G');
    const phoneTitle = normalizeTitle('Samsung Galaxy S24 Ultra');

    expect(tokenContainmentCoefficient(foldTitle, phoneTitle)).toBeLessThan(0.75);
  });
});