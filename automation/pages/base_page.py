"""Page Object Model base class built on explicit waits and BASE_URL."""

from __future__ import annotations

from urllib.parse import urljoin

from selenium.webdriver.common.by import By
from selenium.webdriver.remote.webdriver import WebDriver

from automation.utils.helpers import ExplicitWaits, collect_browser_console_errors, retry_call


class BasePage:
    def __init__(self, driver: WebDriver, base_url: str, timeout_seconds: int = 15) -> None:
        self.driver = driver
        self.base_url = base_url if base_url.endswith("/") else f"{base_url}/"
        self.waits = ExplicitWaits(driver, timeout_seconds=timeout_seconds)

    def build_url(self, route_path: str = "") -> str:
        clean = route_path.lstrip("/")
        return urljoin(self.base_url, clean)

    def open_route(self, route_path: str = "") -> str:
        target = self.build_url(route_path)

        def _nav():
            self.driver.get(target)
            self.waits.wait_document_ready()
            return self.driver.current_url

        return retry_call(_nav, attempts=2)

    def set_viewport(self, width: int, height: int) -> None:
        self.driver.set_window_size(width, height)

    def body_text(self) -> str:
        try:
            return (self.driver.find_element(By.TAG_NAME, "body").text or "").strip()
        except Exception:
            return ""

    def has_horizontal_overflow(self) -> bool:
        try:
            return bool(
                self.driver.execute_script(
                    "return document.documentElement.scrollWidth > window.innerWidth + 2;"
                )
            )
        except Exception:
            return True

    def element_exists(self, css_selector: str) -> bool:
        return len(self.driver.find_elements(By.CSS_SELECTOR, css_selector)) > 0

    def console_errors(self) -> list[str]:
        return collect_browser_console_errors(self.driver)
