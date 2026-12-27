/**
 * Strips noisy marketing data (storage, colors, promo words, category keywords) before comparison.
 */
function normalizeTitle(title) {
  if (!title || typeof title !== 'string') return '';
  let normalized = title.toLowerCase();

  // 1. Remove filler/promo words
  normalized = normalized.replace(/\b(with|and|new|latest|the|for|original|authentic|more)\b/g, ' ');
  
  // 2. Remove storage/battery sizes (e.g., "128gb", "1tb", "32 hr", "32h")
  normalized = normalized.replace(/\b\d+\s*(gb|tb|mb|hr|h)\b/g, ' ');
  
  // 3. Remove common electronics/apparel colors
  normalized = normalized.replace(/\b(blue|red|black|white|green|yellow|purple|silver|gold|gray|grey|midnight|starlight|graphite)\b/g, ' ');

  // 4. Remove generic category/ecommerce noise words
  normalized = normalized.replace(/\b(tws|bluetooth|earbuds|earphones|wireless|playtime|running|sound|sports?|eq3)\b/g, ' ');
  
  // 5. Remove all punctuation
  normalized = normalized.replace(/[^\w\s]/gi, ' ');
  
  // 6. Collapse extra spaces
  return normalized.replace(/\s+/g, ' ').trim();
}

module.exports = { normalizeTitle };