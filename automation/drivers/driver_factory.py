"""Headless Chrome WebDriver factory with console log capture and viewport control."""

from __future__ import annotations

from selenium import webdriver
from selenium.webdriver.chrome.options import Options


def create_chrome_driver(
    *,
    headless: bool = True,
    width: int = 1440,
    height: int = 900,
    timeout_seconds: int = 15,
) -> webdriver.Chrome:
    options = Options()
    if headless:
        options.add_argument("--headless=new")
    options.add_argument("--no-sandbox")
    options.add_argument("--disable-dev-shm-usage")
    options.add_argument("--disable-gpu")
    options.add_argument("--disable-extensions")
    options.add_argument(f"--window-size={width},{height}")
    options.set_capability("goog:loggingPrefs", {"browser": "ALL"})

    driver = webdriver.Chrome(options=options)
    driver.set_page_load_timeout(max(20, timeout_seconds * 2))
    driver.implicitly_wait(0)
    return driver
