function cleanPriceString(priceText) {
  if (!priceText || typeof priceText !== 'string') return null;
  
  // 1. Match the first sequence of numbers, commas, and dots
  const match = priceText.match(/[0-9][0-9.,]*/);
  
  // If no numbers are found (e.g., "Currently unavailable"), return null
  if (!match) return null;
  
  // 2. Remove all commas from the matched sequence
  const numericString = match[0].replace(/,/g, '');
  
  // 3. Parse the final clean string
  const parsed = parseFloat(numericString);
  return isNaN(parsed) ? null : parsed;
}

module.exports = { cleanPriceString };