from fastapi import FastAPI
from pydantic import BaseModel
import pandas as pd

from typing import Any, Optional

from anomaly_detector import detect_price_anomalies, build_grounding_context
from explainer import explain_anomaly_grounded

app = FastAPI(title="PriceTracker Anomaly Service")


class PricePoint(BaseModel):
    scraped_at: str
    price: float


class AnalyzeRequest(BaseModel):
    product_name: str
    currency: str = "INR"
    history: list[PricePoint]


@app.post("/analyze-history")
def analyze_history(payload: AnalyzeRequest):
    if not payload.history:
        return {"points": []}

    df = pd.DataFrame([p.model_dump() for p in payload.history])
    scored = detect_price_anomalies(df)

    results = []
    for idx, row in scored.iterrows():
        item = {
            "scraped_at": str(row["scraped_at"]),
            "price": float(row["price"]),
            "rolling_median": round(float(row["rolling_median"]), 2),
            "robust_z": round(float(row["robust_z"]), 2),
            "is_anomaly": bool(row["is_anomaly"]),
            "severity": row["severity"],
            "signals": row["signals"],
            "explanation": None,
        }
        if item["is_anomaly"]:
            ctx = build_grounding_context(
                scored, idx, payload.product_name, payload.currency
            )
            item["explanation"] = explain_anomaly_grounded(ctx)
        results.append(item)

    return {"points": results}


class RecommendationRequest(BaseModel):
    product_name: str
    currency: str = "INR"
    current_price: float
    lowest_ever: float
    highest_ever: float
    avg_30d: Optional[float] = None
    volatility_score: Optional[float] = 0.0
    label: str = "HOLD"  # BUY, STRONG_BUY, HOLD, WAIT
    target_price: Optional[float] = None
    snapshot_count: int = 0
    latest_anomaly: Optional[dict[str, Any]] = None


def build_fallback_recommendation(req: RecommendationRequest) -> dict:
    price = req.current_price
    cur = req.currency
    avg = req.avg_30d or price
    vs_avg_pct = ((price - avg) / avg * 100) if avg else 0.0

    is_latest_transient = bool(
        req.latest_anomaly
        and req.latest_anomaly.get("is_anomaly")
        and float(req.latest_anomaly.get("price", -1)) == float(price)
        and any(
            "transient" in str(s).lower()
            for s in req.latest_anomaly.get("signals", [])
        )
    )

    if is_latest_transient:
        return {
            "verdict": "VERIFY BEFORE BUYING",
            "headline": f"Current price {cur} {price:,.2f} looks like an unconfirmed outlier.",
            "detail": (
                f"This price deviates sharply from the 30-day average ({cur} {avg:,.2f}) "
                "and matches a transient spike/drop pattern. Check the store listing before ordering."
            ),
            "confidence_note": "Grounded strictly in tracked price history and anomaly signals.",
        }

    if req.label in ("BUY", "STRONG_BUY") or price <= req.lowest_ever:
        headline = (
            f"At {cur} {price:,.2f}, this matches the all-time tracked low."
            if price <= req.lowest_ever
            else f"Good entry point at {cur} {price:,.2f} ({abs(vs_avg_pct):.1f}% below the 30-day average of {cur} {avg:,.2f})."
        )
        target_note = (
            f" It is also at or below your target price of {cur} {req.target_price:,.2f}."
            if req.target_price and price <= req.target_price
            else ""
        )
        return {
            "verdict": "BUY NOW",
            "headline": headline,
            "detail": (
                f"Observed range across {req.snapshot_count} checks is {cur} {req.lowest_ever:,.2f} "
                f"to {cur} {req.highest_ever:,.2f} with {req.volatility_score or 0:.2f}% volatility.{target_note}"
            ),
            "confidence_note": "Grounded strictly in verified historical snapshots without external assumptions.",
        }

    potential_savings = max(0.0, price - req.lowest_ever)
    goal_text = (
        f"your target of {cur} {req.target_price:,.2f}"
        if req.target_price
        else f"the historical low of {cur} {req.lowest_ever:,.2f}"
    )
    return {
        "verdict": "WAIT / HOLD",
        "headline": (
            f"Current price {cur} {price:,.2f} is "
            f"{f'{vs_avg_pct:.1f}% above' if vs_avg_pct > 0 else 'near'} the 30-day average ({cur} {avg:,.2f})."
        ),
        "detail": (
            f"Tracked prices have ranged from {cur} {req.lowest_ever:,.2f} to {cur} {req.highest_ever:,.2f}. "
            f"Waiting for a dip closer to {goal_text} could save up to {cur} {potential_savings:,.2f}."
        ),
        "confidence_note": "Grounded strictly in verified historical snapshots without external assumptions.",
    }


@app.post("/explain-recommendation")
def explain_recommendation(req: RecommendationRequest):
    fallback = build_fallback_recommendation(req)

    # Optional: if you have an LLM explainer helper in ml/explainer.py, call it with
    # only req.model_dump() as grounding context and fall back to `fallback` on error/timeout.
    return fallback