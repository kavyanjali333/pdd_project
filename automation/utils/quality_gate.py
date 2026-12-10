"""CI/CD quality gate: fails workflow if deployment failed or critical pass rate < 95%."""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT_AUTOMATION = Path(__file__).resolve().parent.parent
if str(ROOT_AUTOMATION.parent) not in sys.path:
    sys.path.insert(0, str(ROOT_AUTOMATION.parent))

from automation.config.settings import TEST_RESULTS_DIR


def evaluate_gate() -> int:
    diag_path = TEST_RESULTS_DIR / "JSON" / "deployment-verification.json"
    results_path = TEST_RESULTS_DIR / "JSON" / "execution-results.json"

    if diag_path.exists():
        diag = json.loads(diag_path.read_text(encoding="utf-8"))
        if not diag.get("passed"):
            print(f"QUALITY GATE FAILED: Deployment verification failed: {diag.get('error')}")
            return 1

    if not results_path.exists():
        print("QUALITY GATE FAILED: Missing execution-results.json")
        return 1

    results = json.loads(results_path.read_text(encoding="utf-8"))
    metrics = results.get("seleniumMetrics", {})
    pass_rate = float(metrics.get("pass_rate", 0.0))
    print(
        f"Selenium E2E Summary -> Total: {metrics.get('total')}, "
        f"Passed: {metrics.get('passed')}, Failed: {metrics.get('failed')}, "
        f"Pass Rate: {pass_rate}%"
    )
    if pass_rate < 95.0:
        print(f"QUALITY GATE FAILED: Pass rate {pass_rate}% is below 95.0% threshold.")
        return 1
    print("QUALITY GATE PASSED: Deployment healthy and Pass Rate >= 95.0%.")
    return 0


if __name__ == "__main__":
    raise SystemExit(evaluate_gate())
