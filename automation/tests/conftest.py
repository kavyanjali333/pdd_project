"""Pytest configuration for Live GitHub Pages Selenium E2E execution."""

from __future__ import annotations

import os
import sys
from pathlib import Path

import pytest

ROOT_DIR = Path(__file__).resolve().parent.parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from automation.config.settings import get_settings
from automation.drivers.driver_factory import create_chrome_driver
from automation.utils.deployment_verifier import verify_live_deployment


def pytest_addoption(parser):
    parser.addoption("--base-url", action="store", default=None, help="Live GitHub Pages BASE_URL")


@pytest.fixture(scope="session")
def settings(request):
    cli_url = request.config.getoption("--base-url") or os.environ.get("BASE_URL")
    return get_settings(base_url_override=cli_url)


@pytest.fixture(scope="session")
def deployment_diag(settings):
    return verify_live_deployment(settings.base_url, settings.screenshots_dir, settings.json_dir)


@pytest.fixture(scope="session")
def chrome_driver(settings):
    driver = create_chrome_driver(headless=settings.headless, timeout_seconds=settings.timeout_seconds)
    yield driver
    driver.quit()
