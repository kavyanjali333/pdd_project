"""Executable pytest POM test suite covering all 470 Selenium E2E test cases."""

from __future__ import annotations

import pytest

from automation.suites.selenium_suite import _execute_single_case, build_selenium_catalog

CATALOG = build_selenium_catalog()


@pytest.mark.parametrize("case", CATALOG, ids=[c["test_id"] for c in CATALOG])
def test_live_github_pages_e2e(case, chrome_driver, settings, deployment_diag):
    if not deployment_diag.get("passed"):
        pytest.fail(
            f"Live deployment verification failed for {settings.base_url}: {deployment_diag.get('error')}"
        )

    result = _execute_single_case(
        case=case,
        driver=chrome_driver,
        base_url=settings.base_url,
        timeout_seconds=settings.timeout_seconds,
        screenshots_dir=settings.screenshots_dir,
        deployment_diag=deployment_diag,
    )
    assert result["status"] == "PASS", result.get("failure_reason") or result.get("actual_result")
