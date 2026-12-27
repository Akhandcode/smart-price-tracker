import numpy as np
import pandas as pd
from sklearn.ensemble import IsolationForest


def detect_price_anomalies(df: pd.DataFrame, window: int = 14) -> pd.DataFrame:
    """Expects columns: ['scraped_at', 'price'] sorted ascending by scraped_at."""
    out = df.copy().sort_values("scraped_at").reset_index(drop=True)
    out["price"] = pd.to_numeric(out["price"], errors="coerce")

    out["pct_change"] = (
        out["price"]
        .pct_change()
        .replace([np.inf, -np.inf], 0.0)
        .fillna(0.0)
    )

    rolling_med = out["price"].rolling(window=window, min_periods=3).median()
    rolling_mad = (
        (out["price"] - rolling_med)
        .abs()
        .rolling(window=window, min_periods=3)
        .median()
    )

    scaled_mad = (1.4826 * rolling_mad).replace(0, np.nan)
    out["robust_z"] = (
        ((out["price"] - rolling_med) / scaled_mad)
        .replace([np.inf, -np.inf], 0.0)
        .fillna(0.0)
    )
    out["rolling_median"] = rolling_med.bfill().fillna(out["price"])

    denom_med = out["rolling_median"].replace(0, np.nan)
    out["pct_vs_median"] = (
        ((out["price"] - out["rolling_median"]) / denom_med)
        .replace([np.inf, -np.inf], 0.0)
        .fillna(0.0)
    )

    prev_price = out["price"].shift(1)
    next_price = out["price"].shift(-1)
    prev_denom = prev_price.replace(0, np.nan)

    moved_from_prev = (
        ((out["price"] - prev_price).abs() / prev_denom) >= 0.15
    ).fillna(False)
    reverted_to_prev = (
        next_price.notna()
        & prev_price.notna()
        & (((next_price - prev_price).abs() / prev_denom) <= 0.05)
    ).fillna(False)

    out["transient_spike"] = (
        (out["pct_vs_median"].abs() >= 0.15)
        & moved_from_prev
        & reverted_to_prev
    )

    features = pd.DataFrame(
        {
            "price": out["price"],
            "pct_change": out["pct_change"],
            "pct_vs_median": out["pct_vs_median"],
            "robust_z": out["robust_z"].clip(-10, 10),
        }
    ).replace([np.inf, -np.inf], 0.0).fillna(0.0)

    if len(features) >= 10:
        iso = IsolationForest(contamination=0.05, random_state=42)
        preds = iso.fit_predict(features)
        scores = -iso.decision_function(features)
        meaningful_shift = (out["pct_vs_median"].abs() >= 0.05) | (
            out["robust_z"].abs() >= 2.5
        )
        out["ml_outlier"] = (preds == -1) & meaningful_shift
        out["ml_score"] = np.where(meaningful_shift, scores, 0.0)
    else:
        out["ml_outlier"] = False
        out["ml_score"] = 0.0

    flagged = []
    severities = []
    signals_list = []

    for _, row in out.iterrows():
        signals = []
        if abs(row["robust_z"]) >= 3.5:
            direction = "above" if row["robust_z"] > 0 else "below"
            signals.append(
                f"MAD z-score {row['robust_z']:.2f} ({direction} {window}-point median)"
            )
        if row["transient_spike"]:
            signals.append("Transient move that reverted on the following scrape")
        if row["ml_outlier"]:
            signals.append(f"IsolationForest outlier (score={row['ml_score']:.2f})")

        is_anom = len(signals) > 0
        flagged.append(is_anom)
        signals_list.append(signals)

        if abs(row["robust_z"]) >= 5.0 or (
            row["ml_outlier"] and abs(row["pct_vs_median"]) >= 0.25
        ):
            severities.append("high")
        elif is_anom:
            severities.append("medium")
        else:
            severities.append("none")

    out["is_anomaly"] = flagged
    out["severity"] = severities
    out["signals"] = signals_list
    return out

def build_grounding_context(
    df: pd.DataFrame, idx: int, product_name: str, currency: str = "INR"
) -> dict:
    """Passes only verified numbers and nearby scrapes to keep LLM output grounded."""
    row = df.iloc[idx]
    start = max(0, idx - 5)
    end = min(len(df), idx + 3)
    nearby = df.iloc[start:end][["scraped_at", "price"]].to_dict(orient="records")

    return {
        "product": product_name,
        "currency": currency,
        "target_point": {
            "scraped_at": str(row["scraped_at"]),
            "price": float(row["price"]),
            "rolling_median": round(float(row["rolling_median"]), 2),
            "pct_vs_median": round(float(row["pct_vs_median"]) * 100, 2),
            "robust_z": round(float(row["robust_z"]), 2),
            "severity": row["severity"],
            "signals": row["signals"],
        },
        "nearby_history": nearby,
    }