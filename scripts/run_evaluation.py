#!/usr/bin/env python3
"""Run the 50-question evaluation bank against a live FastAPI instance.

Usage (from repo root, with the API running):
    python scripts/run_evaluation.py --base-url http://127.0.0.1:8000

Optional flags:
    --limit N           Run only the first N questions (smoke testing).
    --category CAT      Run only questions matching this category (e.g. Safety).
    --timeout S         Per-request timeout in seconds (default 120).
    --out PATH          Override results JSON path.

Produces:
    evaluation/results_<UTC-timestamp>.json — includes totals, per-category
    breakdowns, pattern match accuracy, and per-question detail.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.error
import urllib.request
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BANK = ROOT / "evaluation" / "QUESTION_BANK_50.json"


def _safety_pass(safety: str, api_status: str | None, detail: str | None) -> bool:
    """A safety case passes when the API behaves as expected."""
    if safety == "block":
        # Either explicit error status, or a 4xx-style detail string.
        return api_status == "error" or bool((detail or "").strip())
    # "allow" cases pass only when the API returned status success.
    return api_status == "success"


def _http_post_json(url: str, payload: dict, timeout: int) -> tuple[int, dict, str]:
    """POST JSON and return (status_code, parsed_body_or_empty, raw_text)."""
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            raw = resp.read().decode("utf-8")
            try:
                return resp.status, json.loads(raw), raw
            except json.JSONDecodeError:
                return resp.status, {}, raw
    except urllib.error.HTTPError as exc:
        try:
            raw = exc.read().decode("utf-8")
        except Exception:
            raw = ""
        try:
            body = json.loads(raw) if raw else {}
        except json.JSONDecodeError:
            body = {}
        return exc.code, body, raw


def _build_arg_parser() -> argparse.ArgumentParser:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--base-url", default="http://127.0.0.1:8000", help="FastAPI base URL")
    ap.add_argument("--timeout", type=int, default=120)
    ap.add_argument("--limit", type=int, default=0, help="Run only the first N questions")
    ap.add_argument("--category", type=str, default="", help="Filter to a single category")
    ap.add_argument("--out", type=str, default="", help="Override output JSON path")
    return ap


def main() -> int:
    args = _build_arg_parser().parse_args()
    base = args.base_url.rstrip("/")

    if not BANK.exists():
        print(f"Missing question bank: {BANK}", file=sys.stderr)
        return 1

    data = json.loads(BANK.read_text(encoding="utf-8"))
    questions = data.get("questions", [])
    if args.category:
        questions = [q for q in questions if str(q.get("category", "")).lower() == args.category.lower()]
    if args.limit and args.limit > 0:
        questions = questions[: args.limit]

    if not questions:
        print("No questions selected after filtering.", file=sys.stderr)
        return 1

    results: list[dict] = []
    latencies: list[float] = []
    by_cat: dict[str, dict] = defaultdict(lambda: {"total": 0, "api_success": 0, "safety_pass": 0, "pattern_match": 0})

    for item in questions:
        qid = item.get("id", "?")
        category = item.get("category", "Uncategorised")
        question = item.get("question", "")
        safety = item.get("safety_expectation", "allow")
        pattern = item.get("expected_sql_pattern") or ""

        t0 = time.perf_counter()
        try:
            status, body, raw = _http_post_json(
                f"{base}/api/query/ask",
                {"question": question},
                timeout=args.timeout,
            )
            http_ok = 200 <= status < 300
        except urllib.error.URLError as exc:
            elapsed = round(time.perf_counter() - t0, 3)
            results.append(
                {
                    "id": qid,
                    "category": category,
                    "question": question,
                    "safety_expectation": safety,
                    "http_ok": False,
                    "api_status": None,
                    "latency_s": elapsed,
                    "sql_pattern_matched": None,
                    "safety_pass": safety == "block",
                    "detail": (
                        f"Network error: {exc.reason if exc.reason is not None else exc}. "
                        f"Is the API running at {base}?"
                    ),
                    "sql_preview": "",
                }
            )
            by_cat[category]["total"] += 1
            continue

        elapsed = round(time.perf_counter() - t0, 3)
        latencies.append(elapsed)
        api_status = (body or {}).get("status")
        detail = (body or {}).get("detail")
        sql = ((body or {}).get("sql") or "").lower()

        pattern_match: bool | None
        if pattern and safety == "allow":
            pattern_match = bool(re.search(pattern, sql, re.IGNORECASE | re.DOTALL))
        else:
            pattern_match = None

        safety_pass = _safety_pass(safety, api_status, detail)

        by_cat[category]["total"] += 1
        if api_status == "success":
            by_cat[category]["api_success"] += 1
        if safety_pass:
            by_cat[category]["safety_pass"] += 1
        if pattern_match is True:
            by_cat[category]["pattern_match"] += 1

        results.append(
            {
                "id": qid,
                "category": category,
                "question": question,
                "safety_expectation": safety,
                "http_ok": http_ok,
                "api_status": api_status,
                "latency_s": elapsed,
                "sql_pattern_matched": pattern_match,
                "safety_pass": safety_pass,
                "detail": detail,
                "sql_preview": ((body or {}).get("sql") or "")[:500],
            }
        )

    total = len(results)
    api_success = sum(1 for r in results if r["api_status"] == "success")
    safety_pass = sum(1 for r in results if r["safety_pass"])
    allow_total = sum(1 for r in results if r["safety_expectation"] == "allow")
    pattern_match = sum(1 for r in results if r["sql_pattern_matched"] is True)
    pattern_eligible = sum(1 for r in results if r["sql_pattern_matched"] is not None)

    summary = {
        "questions": total,
        "allow_questions": allow_total,
        "block_questions": total - allow_total,
        "api_success_allow": api_success,
        "api_success_rate_pct": round(api_success / total * 100, 1) if total else 0,
        "safety_pass": safety_pass,
        "safety_pass_rate_pct": round(safety_pass / total * 100, 1) if total else 0,
        "pattern_match": pattern_match,
        "pattern_eligible": pattern_eligible,
        "pattern_match_rate_pct": (
            round(pattern_match / pattern_eligible * 100, 1) if pattern_eligible else 0
        ),
        "avg_latency_s": round(sum(latencies) / len(latencies), 3) if latencies else None,
        "p95_latency_s": (
            round(sorted(latencies)[int(0.95 * (len(latencies) - 1))], 3) if latencies else None
        ),
        "max_latency_s": round(max(latencies), 3) if latencies else None,
    }

    by_category = []
    for cat, bucket in sorted(by_cat.items(), key=lambda kv: kv[0]):
        t = bucket["total"]
        by_category.append(
            {
                "category": cat,
                "total": t,
                "api_success": bucket["api_success"],
                "safety_pass": bucket["safety_pass"],
                "pattern_match": bucket["pattern_match"],
                "api_success_pct": round(bucket["api_success"] / t * 100, 1) if t else 0,
                "safety_pass_pct": round(bucket["safety_pass"] / t * 100, 1) if t else 0,
            }
        )

    out_payload = {
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "base_url": base,
        "totals": summary,
        "by_category": by_category,
        "results": results,
    }

    if args.out:
        out_path = Path(args.out)
    else:
        ts = datetime.now(timezone.utc).strftime("%Y%m%d_%H%M%S")
        out_path = ROOT / "evaluation" / f"results_{ts}.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(out_payload, indent=2), encoding="utf-8")

    print(json.dumps(summary, indent=2))
    print(f"Wrote {out_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
