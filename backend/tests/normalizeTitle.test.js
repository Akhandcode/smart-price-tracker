const { normalizeTitle } = require('../src/utils/normalizeTitle');

describe('Title Normalization Pipeline', () => {
  it('strips storage sizes with varying spacing', () => {
    expect(normalizeTitle("Phone 128GB")).toBe("phone");
    expect(normalizeTitle("Phone 256 gb")).toBe("phone");
    expect(normalizeTitle("Laptop 1tb storage")).toBe("laptop storage");
  });

  it('removes common color markers', () => {
    expect(normalizeTitle("Watch Midnight Black")).toBe("watch");
    expect(normalizeTitle("Headphones Starlight")).toBe("headphones");
  });

  it('removes punctuation and filler words', () => {
    expect(normalizeTitle("New! Apple Watch (Latest)")).toBe("apple watch");
  });
});