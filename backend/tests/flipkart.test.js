const { extractPrice } = require('../src/scrapers/flipkart'); // adjust path if needed

describe('Flipkart E002 detection', () => {
  it('throws BLOCKED_E002 when page contains E002 error text', async () => {
    const html = `
      <html>
        <head><title>Flipkart</title></head>
        <body>
          <div>Something went wrong. Please try again later. Error code: E002</div>
        </body>
      </html>
    `;

    // Minimal DOM shim for page.evaluate()
    const mockPage = {
      goto: jest.fn().mockResolvedValue(undefined),
      title: jest.fn().mockResolvedValue('Flipkart'),
      evaluate: jest.fn().mockImplementation(async (fn) => {
        global.document = {
          querySelector: () => null,
          querySelectorAll: () => [],
          body: { innerText: html.replace(/<[^>]+>/g, ' ') },
        };
        try {
          return fn();
        } finally {
          delete global.document;
        }
      }),
    };

    await expect(
      extractPrice(mockPage, 'https://www.flipkart.com/test-product/p/itm123')
    ).rejects.toMatchObject({
      message: 'BLOCKED_E002',
      code: 'BLOCKED_E002',
    });
  });
});