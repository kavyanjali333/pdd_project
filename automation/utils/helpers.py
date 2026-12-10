"""Explicit WebDriver waits, retries, and failure screenshot capture utilities."""

from __future__ import annotations

import re
import time
from pathlib import Path
from typing import Callable, TypeVar

from selenium.common.exceptions import TimeoutException, WebDriverException
from selenium.webdriver.remote.webdriver import WebDriver
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

T = TypeVar("T")


def retry_call(fn: Callable[[], T], attempts: int = 2, delay_seconds: float = 0.6) -> T:
    last_exc: Exception | None = None
    for idx in range(max(1, attempts)):
        try:
            return fn()
        except Exception as exc:
            last_exc = exc
            if idx + 1 < attempts:
                time.sleep(delay_seconds)
    assert last_exc is not None
    raise last_exc


class ExplicitWaits:
    def __init__(self, driver: WebDriver, timeout_seconds: int = 15) -> None:
        self.driver = driver
        self.timeout_seconds = timeout_seconds

    def wait_document_ready(self) -> None:
        WebDriverWait(self.driver, self.timeout_seconds).until(
            lambda d: d.execute_script("return document.readyState") == "complete"
        )

    def wait_visible(self, locator: tuple[str, str]):
        return WebDriverWait(self.driver, self.timeout_seconds).until(
            EC.visibility_of_element_located(locator)
        )

    def wait_clickable(self, locator: tuple[str, str]):
        return WebDriverWait(self.driver, self.timeout_seconds).until(
            EC.element_to_be_clickable(locator)
        )

    def wait_present(self, locator: tuple[str, str]):
        return WebDriverWait(self.driver, self.timeout_seconds).until(
            EC.presence_of_element_located(locator)
        )

    def wait_non_empty_root(self) -> bool:
        try:
            WebDriverWait(self.driver, self.timeout_seconds).until(
                lambda d: len((d.find_element("css selector", "#root").text or "").strip()) > 0
            )
            return True
        except (TimeoutException, WebDriverException):
            return False


def capture_screenshot(driver: WebDriver, screenshots_dir: Path, test_id: str) -> str:
    safe_name = re.sub(r"[^A-Za-z0-9._-]+", "_", test_id)
    target = screenshots_dir / f"{safe_name}_{int(time.time() * 1000)}.png"
    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        driver.save_screenshot(str(target))
        return str(target)
    except Exception:
        return ""


def collect_browser_console_errors(driver: WebDriver) -> list[str]:
    try:
        entries = driver.get_log("browser") or []
        return [
            f"[{e.get('level', 'INFO')}] {e.get('message', '')}"
            for e in entries
            if e.get("level") in {"SEVERE", "WARNING"}
        ][:10]
    except Exception:
        return []
