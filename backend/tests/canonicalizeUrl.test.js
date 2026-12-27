const { canonicalizeProductUrl } = require('../src/utils/canonicalizeUrl');
const { getAllowedHosts, getScraper } = require('../src/scrapers');

describe('URL Canonicalization & Scraper Registry', () => {
  test('collapses Amazon variants into single canonical URL', () => {
    const amznCanonical = 'https://www.amazon.in/dp/B0B8524W4D';
    expect(canonicalizeProductUrl('https://www.amazon.in/dp/B0B8524W4D?th=1')).toBe(amznCanonical);
    expect(canonicalizeProductUrl('https://amazon.in/gp/product/B0B8524W4D/ref=xyz')).toBe(amznCanonical);
    expect(canonicalizeProductUrl('https://www.amazon.in/Some-Text/dp/B0B8524W4D/ref=123')).toBe(amznCanonical);
    expect(canonicalizeProductUrl('https://www.amazon.com/dp/B0B8524W4D?ref=123')).toBe('https://www.amazon.com/dp/B0B8524W4D');
  });

  test('exposes unified host allowlist and scraper lookup from registry', () => {
    expect(getAllowedHosts()).toEqual(expect.arrayContaining(['amazon.in', 'amazon.com', 'flipkart.com']));
    expect(getScraper('https://www.amazon.com/dp/B0B8524W4D')?.id).toBe('amazon');
    expect(getScraper('https://www.flipkart.com/item/p/itm123')?.id).toBe('flipkart');
  });

  test('collapses Flipkart variants into single canonical URL', () => {
    const fkrtCanonical = 'https://www.flipkart.com/apple-iphone-14/p/itm3485a56f6e676?pid=MOBGHWFHABZXUBJZ';
    expect(
      canonicalizeProductUrl('https://www.flipkart.com/apple-iphone-14/p/itm3485a56f6e676?pid=MOBGHWFHABZXUBJZ&lid=LSTMOBGHWFHABZXUBJZXYZ')
    ).toBe(fkrtCanonical);
  });

  test('accepts Flipkart product-page URLs without a pid query parameter', () => {
    const url = 'https://www.flipkart.com/samsung-galaxy-z-fold7-5g-black-256-gb/p/itmd67f8c5016fd9';
    expect(canonicalizeProductUrl(url)).toBe(url);
  });

  test('rejects unsupported domains and short links', () => {
    expect(() => canonicalizeProductUrl('https://amzn.in/d/xyz')).toThrow();
    expect(() => canonicalizeProductUrl('https://dl.flipkart.com/s/xyz')).toThrow();
    expect(() => canonicalizeProductUrl('https://google.com')).toThrow();
  });
});