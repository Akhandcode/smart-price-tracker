/**
 * Generates character bigrams for a given string natively
 */
function getBigrams(str) {  
  const bigrams = new Set();  
  const normalized = str.toLowerCase().replace(/\s+/g, ' ').trim();  
  
  for (let i = 0; i < normalized.length - 1; i++) {    
    bigrams.add(normalized.substring(i, i + 2));  
  }  
  return bigrams;
}

/**
 * Compares two strings using Dice's Coefficient natively
 */
function diceCoefficient(str1, str2) {  
  if (str1 === str2) return 1;  
  if (str1.length < 2 || str2.length < 2) return 0;  
  
  const bigrams1 = getBigrams(str1);  
  const bigrams2 = getBigrams(str2);  
  let intersection = 0;  
  
  for (const bigram of bigrams1) {    
    if (bigrams2.has(bigram)) intersection++;  
  }  
  return (2 * intersection) / (bigrams1.size + bigrams2.size);
}

function tokenContainmentCoefficient(str1, str2) {
  const tokens1 = new Set(str1.toLowerCase().split(/\s+/).filter(Boolean));
  const tokens2 = new Set(str2.toLowerCase().split(/\s+/).filter(Boolean));
  if (!tokens1.size || !tokens2.size) return 0;

  let intersection = 0;
  for (const token of tokens1) {
    if (tokens2.has(token)) intersection += 1;
  }

  return intersection / Math.min(tokens1.size, tokens2.size);
}

module.exports = { diceCoefficient, tokenContainmentCoefficient };