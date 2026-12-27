const { ANOMALY_SERVICE_URL } = require("../config/env");
const logger = require("../utils/logger");

async function analyzePriceHistory({
  productName,
  currency = "INR",
  history = [],
  explainLatestOnly = true,
  timeoutMs = 25000,
}) {
  if (!Array.isArray(history) || history.length === 0) {
    return { points: [], latestAnomaly: null };
  }

  const normalizedHistory = history
    .map((item) => ({
      scraped_at: String(item.scraped_at ?? item.scrapedAt ?? item.createdAt ?? ""),
      price: Number(item.price),
    }))
    .filter((pt) => pt.scraped_at && Number.isFinite(pt.price));

  if (normalizedHistory.length === 0) {
    return { points: [], latestAnomaly: null };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const baseUrl = (ANOMALY_SERVICE_URL || "http://127.0.0.1:8001").replace(/\/$/, "");
    const url = `${baseUrl}/analyze-history?explain_latest_only=${Boolean(explainLatestOnly)}`;

    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        product_name: productName,
        currency,
        history: normalizedHistory,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      const errText = await response.text().catch(() => "");
      logger.warn({ status: response.status, errText, url }, "Anomaly service returned non-OK response");
      return { points: normalizedHistory, latestAnomaly: null };
    }

    const data = await response.json();
    const points = Array.isArray(data.points) ? data.points : normalizedHistory;

    let latestAnomaly = null;
    for (let i = points.length - 1; i >= 0; i--) {
      if (points[i]?.is_anomaly) {
        latestAnomaly = points[i];
        break;
      }
    }

    return { points, latestAnomaly };
  } catch (err) {
    logger.warn({ err }, "Failed to reach anomaly service; falling back to raw history");
    return { points: normalizedHistory, latestAnomaly: null };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function explainProductRecommendation(payload, timeoutMs = 15000) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const baseUrl = (ANOMALY_SERVICE_URL || "http://127.0.0.1:8001").replace(/\/$/, "");
    const response = await fetch(`${baseUrl}/explain-recommendation`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });

    if (!response.ok) return null;
    return await response.json();
  } catch (err) {
    logger.warn({ err }, "Failed to fetch product recommendation explanation from ML service");
    return null;
  } finally {
    clearTimeout(timeoutId);
  }
}

module.exports = { analyzePriceHistory,explainProductRecommendation };