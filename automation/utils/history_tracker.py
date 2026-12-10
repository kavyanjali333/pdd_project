"""Maintains append-only historical CI/CD execution evidence across runs."""

from __future__ import annotations

import csv
import json
import os
import sys
from pathlib import Path

ROOT_AUTOMATION = Path(__file__).resolve().parent.parent
if str(ROOT_AUTOMATION.parent) not in sys.path:
    sys.path.insert(0, str(ROOT_AUTOMATION.parent))

from automation.config.settings import TEST_RESULTS_DIR


def record_history() -> int:
    json_path = TEST_RESULTS_DIR / "JSON" / "execution-results.json"
    if not json_path.exists():
        print("No execution-results.json found to archive.")
        return 0

    data = json.loads(json_path.read_text(encoding="utf-8"))
    history_dir = TEST_RESULTS_DIR / "History"
    history_dir.mkdir(parents=True, exist_ok=True)

    entry = {
        "executionDate": data.get("executionDate"),
        "runId": os.environ.get("CI_RUN_ID", "local"),
        "commitSha": os.environ.get("CI_COMMIT_SHA", "local"),
        "baseUrl": data.get("baseUrl"),
        "deploymentStatus": data.get("deploymentStatus"),
        "seleniumTotal": data.get("seleniumMetrics", {}).get("total", 0),
        "seleniumPassed": data.get("seleniumMetrics", {}).get("passed", 0),
        "seleniumFailed": data.get("seleniumMetrics", {}).get("failed", 0),
        "seleniumPassRate": data.get("seleniumMetrics", {}).get("pass_rate", 0.0),
    }

    jsonl_path = history_dir / "execution-history.jsonl"
    with jsonl_path.open("a", encoding="utf-8") as fh:
        fh.write(json.dumps(entry) + "\n")

    csv_path = history_dir / "execution-history.csv"
    write_header = not csv_path.exists()
    with csv_path.open("a", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=list(entry.keys()))
        if write_header:
            writer.writeheader()
        writer.writerow(entry)

    print(f"Archived historical execution entry to {jsonl_path}")
    return 0


if __name__ == "__main__":
    raise SystemExit(record_history())
