"""Central environment configuration for Phase 7 CI/CD & Live E2E Automation."""

from __future__ import annotations

import os
from dataclasses import dataclass
from pathlib import Path
from urllib.parse import urlparse

DEFAULT_LIVE_BASE_URL = "https://kavyanjali333.github.io/pdd_project/"
FORBIDDEN_HOSTS = {"localhost", "127.0.0.1", "0.0.0.0", "::1"}

AUTOMATION_DIR = Path(__file__).resolve().parent.parent
PROJECT_ROOT = AUTOMATION_DIR.parent
TEST_RESULTS_DIR = PROJECT_ROOT / "Test Results"


def validate_live_base_url(raw_url: str | None) -> str:
    """Validate and normalize BASE_URL while strictly forbidding localhost/local servers."""
    candidate = (raw_url or "").strip() or DEFAULT_LIVE_BASE_URL
    parsed = urlparse(candidate)
    if parsed.scheme not in {"http", "https"} or not parsed.netloc:
        raise ValueError(f"Invalid BASE_URL '{candidate}'. Expected full https:// URL.")

    hostname = (parsed.hostname or "").lower()
    if hostname in FORBIDDEN_HOSTS or hostname.endswith(".local"):
        raise ValueError(
            f"FORBIDDEN BASE_URL '{candidate}': Selenium E2E must NEVER run against localhost or local dev servers."
        )
    if not candidate.endswith("/"):
        candidate += "/"
    return candidate


@dataclass(frozen=True)
class AutomationSettings:
    base_url: str
    backend_api_url: str
    headless: bool
    timeout_seconds: int
    retry_attempts: int
    parallel_workers: int
    appium_server_url: str
    screenshots_dir: Path
    logs_dir: Path
    reports_dir: Path
    excel_dir: Path
    html_dir: Path
    json_dir: Path
    summary_dir: Path
    history_dir: Path


def get_settings(base_url_override: str | None = None, parallel_override: int | None = None) -> AutomationSettings:
    base_url = validate_live_base_url(base_url_override or os.environ.get("BASE_URL"))
    backend_api_url = (os.environ.get("LIVE_API_URL") or "").strip()
    headless = os.environ.get("HEADLESS", "true").lower() != "false"
    timeout_seconds = int(os.environ.get("SELENIUM_TIMEOUT", "15"))
    retry_attempts = int(os.environ.get("SELENIUM_RETRIES", "2"))
    parallel_workers = int(parallel_override or os.environ.get("PARALLEL_WORKERS", "4"))
    appium_server_url = (os.environ.get("APPIUM_SERVER_URL") or "http://127.0.0.1:4723").strip()

    dirs = {
        "screenshots_dir": TEST_RESULTS_DIR / "Screenshots",
        "logs_dir": TEST_RESULTS_DIR / "Logs",
        "reports_dir": AUTOMATION_DIR / "reports",
        "excel_dir": TEST_RESULTS_DIR / "Excel",
        "html_dir": TEST_RESULTS_DIR / "HTML",
        "json_dir": TEST_RESULTS_DIR / "JSON",
        "summary_dir": TEST_RESULTS_DIR / "Summary",
        "history_dir": TEST_RESULTS_DIR / "History",
    }
    for folder in (
        *dirs.values(),
        AUTOMATION_DIR / "screenshots",
        AUTOMATION_DIR / "logs",
    ):
        folder.mkdir(parents=True, exist_ok=True)

    return AutomationSettings(
        base_url=base_url,
        backend_api_url=backend_api_url,
        headless=headless,
        timeout_seconds=timeout_seconds,
        retry_attempts=retry_attempts,
        parallel_workers=max(1, parallel_workers),
        appium_server_url=appium_server_url,
        **dirs,
    )
