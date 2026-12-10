"""Concurrent Load & Latency Smoke Suite (300 live requests against BASE_URL)."""

from __future__ import annotations

import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any
from urllib.parse import urljoin

import requests

from automation.config.settings import AutomationSettings

LOAD_ROUTES = [
    "",
    "countries",
    "visa-categories",
    "compare",
    "eligibility",
    "assistant",
    "how-it-works",
    "about",
    "faqs",
    "contact",
]


def run_load_suite(settings: AutomationSettings) -> list[dict[str, Any]]:
    sla_ms = 2500.0
    tasks = []
    for idx in range(1, 301):
        route = LOAD_ROUTES[(idx - 1) % len(LOAD_ROUTES)]
        tasks.append((idx, route, urljoin(settings.base_url, route)))

    def _hit(item: tuple[int, str, str]) -> dict[str, Any]:
        idx, route, target_url = item
        session = requests.Session()
        start = time.perf_counter()
        try:
            resp = session.get(target_url, timeout=15, allow_redirects=True)
            elapsed = (time.perf_counter() - start) * 1000.0
            ok = resp.status_code == 200 and elapsed <= sla_ms
            reason = ""
            if resp.status_code != 200:
                reason = f"Expected HTTP 200, received HTTP {resp.status_code}"
            elif elapsed > sla_ms:
                reason = f"Latency {elapsed:.1f}ms exceeded {sla_ms}ms SLA"
            return {
                "test_id": f"LOAD-{idx:03d}",
                "module": "Concurrent HTTP Load",
                "priority": "High" if idx <= 60 else "Medium",
                "test_name": f"GET /{route} concurrent request #{idx} (SLA <= {int(sla_ms)}ms)",
                "preconditions": f"Live URL {settings.base_url} reachable",
                "test_steps": f"Send concurrent HTTP GET to {target_url}",
                "expected_result": f"HTTP 200 within {int(sla_ms)}ms",
                "actual_result": f"HTTP {resp.status_code} in {round(elapsed, 2)}ms ({len(resp.content)} bytes)",
                "failure_reason": reason,
                "status": "PASS" if ok else "FAIL",
                "duration_ms": round(elapsed, 2),
                "screenshot": "",
            }
        except Exception as exc:
            elapsed = (time.perf_counter() - start) * 1000.0
            return {
                "test_id": f"LOAD-{idx:03d}",
                "module": "Concurrent HTTP Load",
                "priority": "High",
                "test_name": f"GET /{route} concurrent request #{idx}",
                "preconditions": f"Live URL {settings.base_url} reachable",
                "test_steps": f"Send concurrent HTTP GET to {target_url}",
                "expected_result": "HTTP 200 response",
                "actual_result": f"Request error: {exc}",
                "failure_reason": str(exc),
                "status": "FAIL",
                "duration_ms": round(elapsed, 2),
                "screenshot": "",
            }

    results_by_id: dict[str, dict[str, Any]] = {}
    workers = max(4, min(16, settings.parallel_workers * 3))
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = {pool.submit(_hit, t): f"LOAD-{t[0]:03d}" for t in tasks}
        for fut in as_completed(futures):
            res = fut.result()
            results_by_id[res["test_id"]] = res

    return [results_by_id[f"LOAD-{i:03d}"] for i in range(1, 301)]
