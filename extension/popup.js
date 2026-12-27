const APP_URL = 'http://localhost:5173/';

const SUPPORTED_HOSTS = [
  'amazon.in',
  'amazon.com',
  'flipkart.com',
];

function isSupportedProductUrl(rawUrl) {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return false;
    }
    const hostname = parsed.hostname.toLowerCase();
    return SUPPORTED_HOSTS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`)
    );
  } catch {
    return false;
  }
}

async function initPopup() {
  const statusEl = document.getElementById('status');

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.url || !isSupportedProductUrl(tab.url)) {
      statusEl.textContent =
        'This store isn’t supported yet. Open an Amazon or Flipkart product page to track it.';
      return;
    }

    const targetUrl = `${APP_URL.replace(/\/+$/, '')}/products/new?url=${encodeURIComponent(tab.url)}`;
    await chrome.tabs.create({ url: targetUrl });
    window.close();
  } catch {
    statusEl.textContent = 'Could not read the active tab URL.';
  }
}

document.addEventListener('DOMContentLoaded', initPopup);