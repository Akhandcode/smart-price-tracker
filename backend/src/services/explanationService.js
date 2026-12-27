const crypto = require('crypto');
const { z } = require('zod');
const logger = require('../utils/logger');

const ExplanationSchema = z.object({
  headline: z.string().min(5).max(140),
  reason: z.string().min(10).max(320),
  confidence: z.enum(['high', 'medium', 'low']),
});

function buildInputHash(input) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(input))
    .digest('hex');
}

function formatInr(value) {
  const num = Number(value);
  if (!Number.isFinite(num)) return null;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

/**
 * Extracts all numbers from generated text and verifies each one appears
 * in the allowed input numbers (allowing rounding/comma formatting).
 */
function verifyNumbersGrounded(text, input) {
  const allowedNumbers = new Set();

  for (const val of Object.values(input)) {
    const num = Number(val);
    if (Number.isFinite(num)) {
      allowedNumbers.add(num);
      allowedNumbers.add(Math.round(num));
      allowedNumbers.add(Number(num.toFixed(1)));
      allowedNumbers.add(Number(num.toFixed(2)));
    }
  }

  // Match integers/decimals with optional commas (e.g. 1,499 or 27.3)
  const matches = text.match(/\d[\d,]*(?:\.\d+)?/g) || [];
  for (const raw of matches) {
    const parsed = Number(raw.replace(/,/g, ''));
    if (!Number.isFinite(parsed)) continue;

    // Allow common time-window reference "30" (for 30-day average)
    if (parsed === 30) continue;

    if (!allowedNumbers.has(parsed) && !allowedNumbers.has(Math.round(parsed))) {
      return { valid: false, ungroundedNumber: raw };
    }
  }

  return { valid: true, ungroundedNumber: null };
}

function buildFallbackExplanation(input) {
  const current = formatInr(input.currentPrice);
  const avg = formatInr(input.avg30d);
  const low = formatInr(input.lowestEver);
  const high = formatInr(input.highestEver);

  let headline = `Current price is ${current}.`;
  if (input.label === 'BUY') {
    headline =
      input.currentPrice <= input.lowestEver
        ? `At ${current}, this matches the lowest tracked price.`
        : `At ${current}, this is below the 30-day average of ${avg}.`;
  } else if (input.label === 'WAIT') {
    headline = `At ${current}, this is above the 30-day average of ${avg}.`;
  } else {
    headline = `At ${current}, this is near the 30-day average of ${avg}.`;
  }

  const reason = `Tracked between ${low} and ${high} across ${input.snapshotCount} valid checks.`;
  const confidence =
    input.snapshotCount >= 10 ? 'high' : input.snapshotCount >= 4 ? 'medium' : 'low';

  return { headline, reason, confidence };
}

async function callModel(input) {
  const apiUrl = process.env.LLM_API_URL;
  const apiKey = process.env.LLM_API_KEY;
  const model = process.env.LLM_MODEL || 'gpt-4o-mini';

  if (!apiUrl || !apiKey) {
    return null; // No LLM configured -> will use deterministic fallback
  }

  const systemPrompt = [
    'You narrate price tracker statistics for everyday shoppers.',
    'Rules:',
    '1. NEVER compute new numbers, percentages, or savings. ONLY use numbers present in the input JSON.',
    '2. Write plain, simple English. No ML jargon or technical terms.',
    '3. Return ONLY valid JSON matching: {"headline": string, "reason": string, "confidence": "high"|"medium"|"low"}.',
  ].join('\n');

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: JSON.stringify(input) },
      ],
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!response.ok) {
    throw new Error(`LLM request failed with status ${response.status}`);
  }

  const data = await response.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content) throw new Error('Empty LLM response');

  return JSON.parse(content);
}

async function generateGroundedExplanation(input) {
  const inputHash = buildInputHash(input);

  // Try LLM up to 2 times (initial + 1 retry)
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    try {
      const raw = await callModel(input);
      if (!raw) break; // No LLM configured

      const parsed = ExplanationSchema.safeParse(raw);
      if (!parsed.success) {
        logger.warn({ attempt, issues: parsed.error.issues }, 'LLM output failed Zod validation');
        continue;
      }

      const combinedText = `${parsed.data.headline} ${parsed.data.reason}`;
      const grounding = verifyNumbersGrounded(combinedText, input);
      if (!grounding.valid) {
        logger.warn(
          { attempt, ungroundedNumber: grounding.ungroundedNumber },
          'LLM output failed number-grounding check; discarding'
        );
        continue;
      }

      return { ...parsed.data, hash: inputHash, source: 'llm' };
    } catch (err) {
      logger.warn({ attempt, err: err.message }, 'LLM explanation generation attempt failed');
    }
  }

  // Deterministic fallback
  const fallback = buildFallbackExplanation(input);
  return { ...fallback, hash: inputHash, source: 'template' };
}

module.exports = {
  buildInputHash,
  buildFallbackExplanation,
  generateGroundedExplanation,
};