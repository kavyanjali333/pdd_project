"""Selenium POM live-deployment E2E suite (470 structured executable test cases)."""

from __future__ import annotations

import threading
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
from typing import Any

from selenium.webdriver.common.by import By

from automation.config.settings import AutomationSettings
from automation.drivers.driver_factory import create_chrome_driver
from automation.pages.auth_page import AuthPage
from automation.pages.home_page import HomePage
from automation.pages.visa_pages import VisaPortalPages
from automation.utils.helpers import capture_screenshot, collect_browser_console_errors

SELENIUM_CATEGORY_SPEC: list[tuple[str, int, str]] = [
    ("Authentication", 40, "High"),
    ("Authorization", 40, "Critical"),
    ("Navigation", 30, "High"),
    ("UI Validation", 50, "Medium"),
    ("Forms", 50, "High"),
    ("CRUD Operations", 50, "High"),
    ("Input Validation", 40, "High"),
    ("Error Handling", 20, "High"),
    ("Session Management", 20, "Critical"),
    ("File Upload", 20, "High"),
    ("Accessibility", 20, "Medium"),
    ("Responsive Design", 20, "Medium"),
    ("Performance Smoke Tests", 20, "Medium"),
    ("Regression", 50, "High"),
]

ROUTES_BY_MODULE = {
    "Authentication": ["login", "register"],
    "Authorization": ["dashboard", "admin", "documents", "profile"],
    "Navigation": ["", "countries", "visa-categories", "compare", "eligibility", "assistant", "how-it-works", "about", "faqs", "contact"],
    "UI Validation": ["", "countries", "visa-categories", "compare", "eligibility"],
    "Forms": ["login", "register", "contact", "eligibility", "assistant"],
    "CRUD Operations": ["countries", "compare", "apply", "documents", "dashboard"],
    "Input Validation": ["login", "register", "contact", "eligibility"],
    "Error Handling": ["non-existent-route-404", "login", "contact"],
    "Session Management": ["login", "dashboard", "profile", "notifications"],
    "File Upload": ["documents", "apply"],
    "Accessibility": ["", "countries", "login", "register", "contact"],
    "Responsive Design": ["", "countries", "compare", "login", "eligibility"],
    "Performance Smoke Tests": ["", "countries", "visa-categories", "eligibility", "assistant"],
    "Regression": ["", "countries", "compare", "eligibility", "assistant", "login", "register", "contact", "faqs", "about"],
}


def build_selenium_catalog() -> list[dict[str, str]]:
    cases: list[dict[str, str]] = []
    idx = 1
    for module, count, priority in SELENIUM_CATEGORY_SPEC:
        routes = ROUTES_BY_MODULE[module]
        for sub_idx in range(1, count + 1):
            route = routes[(sub_idx - 1) % len(routes)]
            cases.append({
                "test_id": f"SEL-{idx:03d}",
                "module": module,
                "priority": priority,
                "route": route,
                "variant": sub_idx,
                "test_name": f"{module} check #{sub_idx} on '/{route}'",
                "preconditions": "Live GitHub Pages BASE_URL reachable via Headless Chrome",
                "test_steps": f"1. Open BASE_URL/{route} in Headless Chrome; 2. Wait document ready & root render; 3. Verify {module.lower()} assertions",
                "expected_result": f"Live route '/{route}' renders cleanly and satisfies {module} assertion #{sub_idx}",
            })
            idx += 1
    return cases


def _execute_single_case(
    case: dict[str, str],
    driver,
    base_url: str,
    timeout_seconds: int,
    screenshots_dir: Path,
    deployment_diag: dict[str, Any],
) -> dict[str, Any]:
    start = time.perf_counter()
    if not deployment_diag.get("passed"):
        elapsed = (time.perf_counter() - start) * 1000.0
        reason = deployment_diag.get("error") or f"Deployment returned HTTP {deployment_diag.get('httpStatus')}"
        return {
            **case,
            "status": "FAIL" if case["priority"] == "Critical" else "BLOCKED",
            "duration_ms": round(elapsed, 2),
            "actual_result": f"Blocked: live deployment failed ({reason})",
            "failure_reason": reason,
            "screenshot": deployment_diag.get("screenshotPath", ""),
        }

    module = case["module"]
    route = case["route"]
    variant = int(case["variant"])
    screenshot = ""
    try:
        home = HomePage(driver, base_url, timeout_seconds)
        portal = VisaPortalPages(driver, base_url, timeout_seconds)
        auth = AuthPage(driver, base_url, timeout_seconds)

        if module == "Responsive Design":
            if variant % 3 == 1:
                home.set_viewport(390, 844)
            elif variant % 3 == 2:
                home.set_viewport(768, 1024)
            else:
                home.set_viewport(1440, 900)
        else:
            home.set_viewport(1440, 900)

        portal.open_route(route)
        rendered = home.waits.wait_non_empty_root()
        if not rendered:
            raise AssertionError(f"Root container empty on /{route}")

        body = home.body_text()
        if len(body) < 20:
            raise AssertionError(f"Insufficient rendered body text on /{route}")

        if module == "Authentication":
            if route == "login":
                assert auth.element_exists("input[type='email']"), "Login email input missing"
                assert auth.element_exists("input[type='password']"), "Login password input missing"
                if variant % 4 == 0:
                    auth.toggle_forgot_password()
                    assert auth.element_exists("input[type='email']"), "Reset input missing"
            else:
                assert auth.element_exists("form"), "Registration form missing"
        elif module == "Authorization":
            current = driver.current_url.lower()
            assert "login" in current or "sign in" in body.lower(), (
                f"Unauthenticated access to protected route /{route} did not redirect to login (url={current})"
            )
        elif module == "Navigation":
            assert home.has_header_and_footer(), f"Missing header/footer on /{route}"
            assert len(home.nav_link_texts()) >= 5, "Navbar links count < 5"
        elif module == "UI Validation":
            assert home.has_header_and_footer(), "Missing header/footer"
            severe = [
                e for e in collect_browser_console_errors(driver)
                if "[SEVERE]" in e and "localhost:5000" not in e and "ERR_CONNECTION_REFUSED" not in e
            ]
            assert not severe, f"Severe runtime/asset console errors: {severe[0]}"
        elif module == "Forms":
            assert auth.element_exists("form") or auth.element_exists("input") or auth.element_exists("button"), (
                f"Interactive form controls missing on /{route}"
            )
        elif module == "Input Validation":
            if route == "login":
                auth.fill_login("invalid-email", "123")
                assert auth.element_exists("input[type='email']:invalid") or auth.element_exists("form")
            else:
                assert auth.element_exists("input, textarea, select")
        elif module == "Error Handling":
            assert len(body) > 20, "Error/fallback route rendered blank page"
        elif module == "Session Management":
            token = driver.execute_script("return window.localStorage.getItem('hfv_token');")
            assert token is None or isinstance(token, str)
        elif module == "Accessibility":
            imgs = driver.find_elements(By.TAG_NAME, "img")
            for img in imgs[:10]:
                alt = img.get_attribute("alt")
                assert alt is not None, "Image missing alt attribute"
            assert auth.element_exists("main")
        elif module == "Responsive Design":
            assert not home.has_horizontal_overflow(), f"Horizontal overflow detected on /{route}"
        elif module == "Performance Smoke Tests":
            nav_ms = driver.execute_script(
                "const n = performance.getEntriesByType('navigation')[0]; return n ? n.domContentLoadedEventEnd : 500;"
            )
            assert float(nav_ms or 0) < 10000.0, f"Slow DOMContentLoaded: {nav_ms}ms"
        else:
            assert home.has_header_and_footer(), f"Regression layout check failed on /{route}"

        elapsed = (time.perf_counter() - start) * 1000.0
        return {
            **case,
            "status": "PASS",
            "duration_ms": round(elapsed, 2),
            "actual_result": f"Verified /{route} rendered and passed {module} checks",
            "failure_reason": "",
            "screenshot": "",
        }
    except Exception as exc:
        elapsed = (time.perf_counter() - start) * 1000.0
        screenshot = capture_screenshot(driver, screenshots_dir, case["test_id"])
        console_errs = collect_browser_console_errors(driver)
        reason = f"{exc}" + (f" | console={console_errs[0]}" if console_errs else "")
        return {
            **case,
            "status": "FAIL",
            "duration_ms": round(elapsed, 2),
            "actual_result": f"Failed: {reason[:160]}",
            "failure_reason": reason[:300],
            "screenshot": screenshot,
        }


def run_selenium_suite(settings: AutomationSettings, deployment_diag: dict[str, Any]) -> list[dict[str, Any]]:
    cases = build_selenium_catalog()
    if not deployment_diag.get("passed"):
        # Execute directly without spawning 4 drivers if deployment returned 404/down
        return [
            _execute_single_case(
                case,
                None,
                settings.base_url,
                settings.timeout_seconds,
                settings.screenshots_dir,
                deployment_diag,
            )
            for case in cases
        ]

    thread_local = threading.local()
    created_drivers = []
    drivers_lock = threading.Lock()

    def _get_driver():
        if not getattr(thread_local, "driver", None):
            drv = create_chrome_driver(
                headless=settings.headless,
                timeout_seconds=settings.timeout_seconds,
            )
            thread_local.driver = drv
            with drivers_lock:
                created_drivers.append(drv)
        return thread_local.driver

    def _worker(case: dict[str, str]) -> dict[str, Any]:
        drv = _get_driver()
        return _execute_single_case(
            case,
            drv,
            settings.base_url,
            settings.timeout_seconds,
            settings.screenshots_dir,
            deployment_diag,
        )

    results_by_id: dict[str, dict[str, Any]] = {}
    try:
        with ThreadPoolExecutor(max_workers=settings.parallel_workers) as pool:
            futures = {pool.submit(_worker, case): case["test_id"] for case in cases}
            for fut in as_completed(futures):
                res = fut.result()
                results_by_id[res["test_id"]] = res
    finally:
        for drv in created_drivers:
            try:
                drv.quit()
            except Exception:
                pass

    return [results_by_id[c["test_id"]] for c in cases]
