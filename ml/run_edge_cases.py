import json
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path

BASE_URL = "http://localhost:8001/analyze-history"
PAYLOAD_FILE = Path("payload.json")


def make_series(prices, start=None, step_hours=6):
    t0 = start or datetime(2026, 11, 1, 0, 0, tzinfo=timezone.utc)
    return [
        {
            "scraped_at": (t0 + timedelta(hours=i * step_hours)).isoformat(),
            "price": p,
        }
        for i, p in enumerate(prices)
    ]


def post_payload(body_obj):
    if isinstance(body_obj, str):
        PAYLOAD_FILE.write_text(body_obj, encoding="utf-8")
    else:
        PAYLOAD_FILE.write_text(json.dumps(body_obj), encoding="utf-8")

    cmd = [
        "curl.exe",
        "-s",
        "-w",
        "\nHTTP_STATUS:%{http_code}",
        "-X",
        "POST",
        BASE_URL,
        "-H",
        "Content-Type: application/json",
        "-d",
        "@payload.json",
    ]
    proc = subprocess.run(cmd, capture_output=True, text=True)
    raw = proc.stdout.strip()
    parts = raw.rsplit("\nHTTP_STATUS:", 1)
    body_text = parts[0] if len(parts) == 2 else raw
    status = parts[1] if len(parts) == 2 else "ERR"
    return status, body_text


cases = [
    (
        "1. Transient ₹1 spike/drop then back to ₹1000",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": make_series([1000] * 20 + [1] + [1000] * 5),
        },
    ),
    (
        "2. 20 readings at ₹1000, newest is ₹1",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": make_series([1000] * 20 + [1]),
        },
    ),
    (
        "3. Level shift: 20 at ₹1000, then 700 for 8 readings",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": make_series([1000] * 20 + [700] * 8),
        },
    ),
    (
        "4. 100 clean noisy readings",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": make_series(
                [1000 + ((i * 7) % 19) - 9 for i in range(100)]
            ),
        },
    ),
    (
        "5. 7 readings, newest is ₹1",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": make_series([1000] * 6 + [1]),
        },
    ),
    (
        "6a. Series containing a 0",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": make_series([1000] * 10 + [0] + [1000] * 9),
        },
    ),
    (
        "6b. Duplicate timestamps",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": [
                {"scraped_at": "2026-11-01T00:00:00+00:00", "price": 1000},
                {"scraped_at": "2026-11-01T00:00:00+00:00", "price": 950},
                {"scraped_at": "2026-11-01T06:00:00+00:00", "price": 1000},
            ],
        },
    ),
    (
        "7a. Empty history list",
        {
            "product_name": "Test Item",
            "currency": "INR",
            "history": [],
        },
    ),
    (
        "7b. Malformed JSON body",
        "{not valid json",
    ),
]

for title, payload in cases:
    print("=" * 60)
    print(title)
    status, resp = post_payload(payload)
    print(f"Status: {status}")
    try:
        parsed = json.loads(resp)
        # Print compact summary + any flagged points
        points = parsed.get("points") if isinstance(parsed, dict) else None
        if isinstance(points, list):
            flagged = [
                p for p in points if p.get("is_anomaly") or p.get("status") == "pending"
            ]
            print(f"Total points: {len(points)} | Flagged/pending count: {len(flagged)}")
            print(json.dumps(flagged[-3:], indent=2))
        else:
            print(json.dumps(parsed, indent=2))
    except Exception:
        print(resp[:1000])