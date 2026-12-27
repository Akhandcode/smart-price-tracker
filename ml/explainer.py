import hashlib
import json
import os
import requests

_EXPLANATION_CACHE: dict[str, dict] = {}


def _cache_key(context: dict, model_name: str) -> str:
    payload = json.dumps({"model": model_name, "context": context.get("target_point")}, sort_keys=True)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def build_fallback_explanation(context: dict) -> dict:
    tp = context["target_point"]
    currency = context.get("currency", "INR")
    diff_pct = tp["pct_vs_median"]
    direction = "above" if diff_pct >= 0 else "below"
    return {
        "summary": (
            f"Recorded at {currency} {tp['price']:,.2f} on {tp['scraped_at']}, which is "
            f"{abs(diff_pct):.1f}% {direction} the rolling median of {currency} {tp['rolling_median']:,.2f}."
        ),
        "what_changed": (
            f"MAD z-score: {tp['robust_z']:.2f}; "
            f"signals: {', '.join(tp['signals']) or 'none'}."
        ),
        "confidence_note": (
            "Generated from statistical and ML outlier signals without external market assumptions."
        ),
    }


def explain_anomaly_grounded(
    context: dict, ollama_url: str | None = None, model: str | None = None
) -> dict:
    base_url = (ollama_url or os.getenv("OLLAMA_URL", "http://localhost:11434")).rstrip("/")
    model_name = model or os.getenv("OLLAMA_MODEL", "qwen2.5:3b")
    key = _cache_key(context, model_name)

    if key in _EXPLANATION_CACHE:
        return _EXPLANATION_CACHE[key]

    system_prompt = (
        "Explain the price anomaly briefly and strictly from the provided JSON. "
        "Never invent numbers, dates, or outside causes not in the JSON. "
        "Return JSON only with short strings for keys: summary, what_changed, confidence_note."
    )

    try:
        resp = requests.post(
            f"{base_url}/api/chat",
            json={
                "model": model_name,
                "stream": False,
                "format": "json",
                "keep_alive": os.getenv("OLLAMA_KEEP_ALIVE", "30m"),
                "options": {"num_predict": 140, "temperature": 0.1},
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": json.dumps(context)},
                ],
            },
            timeout=6,
        )
        resp.raise_for_status()
        content = resp.json().get("message", {}).get("content", "")
        parsed = json.loads(content)
        if all(k in parsed for k in ("summary", "what_changed", "confidence_note")):
            _EXPLANATION_CACHE[key] = parsed
            return parsed
    except Exception:
        pass

    fallback = build_fallback_explanation(context)
    _EXPLANATION_CACHE[key] = fallback
    return fallback