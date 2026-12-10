"""Live GitHub Pages deployment availability, asset integrity, and render verifier."""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
from pathlib import Path
from urllib.parse import urljoin

import requests

ROOT_AUTOMATION = Path(__file__).resolve().parent.parent
if str(ROOT_AUTOMATION.parent) not in sys.path:
    sys.path.insert(0, str(ROOT_AUTOMATION.parent))

from automation.config.settings import get_settings
from automation.drivers.driver_factory import create_chrome_driver
from automation.utils.helpers import ExplicitWaits, capture_screenshot, collect_browser_console_errors


def wait_for_deployment(base_url: str, timeout_seconds: int = 180, poll_interval: int = 10) -> tuple[bool, int, str]:
    deadline = time.time() + timeout_seconds
    last_status = 0
    last_error = ""
    while time.time() <= deadline:
        try:
            resp = requests.get(base_url, timeout=15, allow_redirects=True)
            last_status = resp.status_code
            if resp.status_code == 200 and "<div id=\"root\">" in resp.text:
                return True, resp.status_code, ""
            last_error = f"HTTP {resp.status_code}"
        except Exception as exc:
            last_error = str(exc)
        time.sleep(poll_interval)
    return False, last_status, last_error


def verify_live_deployment(base_url: str, screenshots_dir: Path, json_dir: Path) -> dict:
    diagnostics: dict = {
        "baseUrl": base_url,
        "httpStatus": 0,
        "cssAssetsChecked": [],
        "jsAssetsChecked": [],
        "domRendered": False,
        "consoleErrors": [],
        "screenshotPath": "",
        "passed": False,
        "error": "",
    }

    try:
        resp = requests.get(base_url, timeout=20, allow_redirects=True)
        diagnostics["httpStatus"] = resp.status_code
        if resp.status_code != 200:
            diagnostics["error"] = f"Live URL {base_url} returned HTTP {resp.status_code}."
            # Capture visual diagnostic even on HTTP 404
            driver = None
            try:
                driver = create_chrome_driver(headless=True)
                driver.get(base_url)
                diagnostics["screenshotPath"] = capture_screenshot(driver, screenshots_dir, "deployment_http_error")
            except Exception:
                pass
            finally:
                if driver is not None:
                    driver.quit()
            _write_diag(json_dir, diagnostics)
            return diagnostics

        html = resp.text
        css_hrefs = re.findall(r'<link[^>]+rel=["\']stylesheet["\'][^>]+href=["\']([^"\']+)["\']', html, re.I)
        js_srcs = re.findall(r'<script[^>]+src=["\']([^"\']+)["\']', html, re.I)

        for href in css_hrefs:
            asset_url = urljoin(base_url, href)
            asset_resp = requests.get(asset_url, timeout=15)
            diagnostics["cssAssetsChecked"].append(
                {"url": asset_url, "status": asset_resp.status_code, "bytes": len(asset_resp.content)}
            )
            if asset_resp.status_code != 200 or len(asset_resp.content) == 0:
                diagnostics["error"] = f"CSS asset failed to load: {asset_url} ({asset_resp.status_code})"
                _write_diag(json_dir, diagnostics)
                return diagnostics

        for src in js_srcs:
            asset_url = urljoin(base_url, src)
            asset_resp = requests.get(asset_url, timeout=15)
            diagnostics["jsAssetsChecked"].append(
                {"url": asset_url, "status": asset_resp.status_code, "bytes": len(asset_resp.content)}
            )
            if asset_resp.status_code != 200 or len(asset_resp.content) == 0:
                diagnostics["error"] = f"JS asset failed to load: {asset_url} ({asset_resp.status_code})"
                _write_diag(json_dir, diagnostics)
                return diagnostics

        driver = create_chrome_driver(headless=True)
        try:
            driver.get(base_url)
            waits = ExplicitWaits(driver, timeout_seconds=15)
            waits.wait_document_ready()
            rendered = waits.wait_non_empty_root()
            diagnostics["domRendered"] = rendered
            diagnostics["title"] = driver.title
            diagnostics["consoleErrors"] = collect_browser_console_errors(driver)
            diagnostics["screenshotPath"] = capture_screenshot(driver, screenshots_dir, "deployment_verified")
            if not rendered:
                diagnostics["error"] = "Main #root element rendered empty content."
            elif not css_hrefs or not js_srcs:
                diagnostics["error"] = "Missing built CSS or JS bundle links in index.html."
            else:
                diagnostics["passed"] = True
        finally:
            driver.quit()
    except Exception as exc:
        diagnostics["error"] = str(exc)

    _write_diag(json_dir, diagnostics)
    return diagnostics


def _write_diag(json_dir: Path, diagnostics: dict) -> None:
    json_dir.mkdir(parents=True, exist_ok=True)
    (json_dir / "deployment-verification.json").write_text(
        json.dumps(diagnostics, indent=2),
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify live GitHub Pages deployment")
    parser.add_argument("--base-url", default=None)
    parser.add_argument("--wait", action="store_true")
    parser.add_argument("--timeout", type=int, default=180)
    parser.add_argument("--strict", action="store_true")
    args = parser.parse_args()

    settings = get_settings(base_url_override=args.base_url)
    if args.wait:
        ok, code, err = wait_for_deployment(settings.base_url, timeout_seconds=args.timeout)
        print(f"Wait for {settings.base_url}: ok={ok}, status={code}, err={err}")
        if not ok and args.strict:
            return 1
        if args.wait and not args.strict:
            return 0 if ok else 1

    diag = verify_live_deployment(settings.base_url, settings.screenshots_dir, settings.json_dir)
    print(json.dumps(diag, indent=2))
    return 0 if diag["passed"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
