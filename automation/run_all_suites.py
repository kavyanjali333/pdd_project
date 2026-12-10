"""Master runner executing all Phase 7 suites and generating Excel, HTML, JSON, and Summary evidence."""

from __future__ import annotations

import argparse
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
if str(ROOT_DIR) not in sys.path:
    sys.path.insert(0, str(ROOT_DIR))

from automation.config.settings import get_settings
from automation.suites.appium_suite import run_appium_suite
from automation.suites.deploy_suite import run_deploy_suite
from automation.suites.load_suite import run_load_suite
from automation.suites.selenium_suite import run_selenium_suite
from automation.suites.unit_suite import run_unit_suite
from automation.suites.validation_suite import run_validation_suite
from automation.suites.vulnerability_suite import run_vulnerability_suite
from automation.utils.deployment_verifier import verify_live_deployment
from automation.utils.history_tracker import record_history
from automation.utils.logger import get_logger
from automation.utils.reporters import (
    generate_html_reports,
    write_automation_workbook,
    write_filtered_workbook,
    write_json_and_summary,
    write_summary_workbook,
)


def main() -> int:
    parser = argparse.ArgumentParser(description="Execute Phase 7 test suites and build reports")
    parser.add_argument("--base-url", default=None, help="Live GitHub Pages BASE_URL")
    parser.add_argument("--parallel", type=int, default=4, help="Parallel Selenium worker count")
    args = parser.parse_args()

    settings = get_settings(base_url_override=args.base_url, parallel_override=args.parallel)
    logger = get_logger(log_dir=settings.logs_dir)
    executed_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    logger.info(f"Starting Phase 7 suite execution against BASE_URL={settings.base_url}")
    deployment_diag = verify_live_deployment(
        settings.base_url,
        settings.screenshots_dir,
        settings.json_dir,
    )
    deploy_status = "PASS" if deployment_diag.get("passed") else "FAIL"
    build_status = os.environ.get("BUILD_STATUS", "PASS")
    logger.info(f"Deployment verification: {deploy_status} (httpStatus={deployment_diag.get('httpStatus')})")

    # 1. Selenium Web E2E (470 cases)
    logger.info("Running Selenium Live E2E Suite (470 cases)...")
    selenium_results = run_selenium_suite(settings, deployment_diag)
    selenium_metrics = write_automation_workbook(
        settings.excel_dir / "Automation_Test_Report.xlsx",
        selenium_results,
        suite_title="Selenium Live GitHub Pages E2E",
    )
    write_filtered_workbook(
        settings.excel_dir / "Passed_Test_Cases.xlsx",
        "Passed Tests",
        [r for r in selenium_results if r["status"] == "PASS"],
    )
    write_filtered_workbook(
        settings.excel_dir / "Failed_Test_Cases.xlsx",
        "Failed & Blocked Tests",
        [r for r in selenium_results if r["status"] in {"FAIL", "BLOCKED"}],
    )

    # 2..7 Separate 300-case Excel suites
    suite_runners = [
        ("Selenium Live E2E", "Automation_Test_Report.xlsx", selenium_results, selenium_metrics),
    ]

    extra_specs = [
        ("Appium Android Mobile", "Appium_Mobile_Test_Report.xlsx", lambda: run_appium_suite(settings)),
        ("Unit Tests", "Unit_Test_Report.xlsx", run_unit_suite),
        ("Load Tests", "Load_Test_Report.xlsx", lambda: run_load_suite(settings)),
        ("Validation Tests", "Validation_Test_Report.xlsx", run_validation_suite),
        ("Vulnerability Tests", "Vulnerability_Test_Report.xlsx", run_vulnerability_suite),
        ("Deploy Tests", "Deploy_Test_Report.xlsx", lambda: run_deploy_suite(settings, deployment_diag)),
    ]

    for suite_name, filename, runner_fn in extra_specs:
        logger.info(f"Running {suite_name} Suite (300+ cases)...")
        rows = runner_fn()
        metrics = write_automation_workbook(
            settings.excel_dir / filename,
            rows,
            suite_title=suite_name,
        )
        suite_runners.append((suite_name, filename, rows, metrics))
        logger.info(
            f"Completed {suite_name}: total={metrics['total']}, passed={metrics['passed']}, "
            f"failed={metrics['failed']}, blocked={metrics['blocked']} -> {filename}"
        )

    suite_summaries = {
        name: {"metrics": metrics, "excel_file": filename}
        for name, filename, _rows, metrics in suite_runners
    }

    write_summary_workbook(settings.excel_dir / "Summary_Report.xlsx", suite_summaries)
    generate_html_reports(
        settings.html_dir,
        settings.base_url,
        selenium_results,
        selenium_metrics,
        suite_summaries,
        executed_at,
    )
    write_json_and_summary(
        settings.json_dir,
        settings.summary_dir,
        settings.base_url,
        build_status,
        deploy_status,
        selenium_results,
        selenium_metrics,
        suite_summaries,
        executed_at,
    )
    record_history()
    logger.info(f"All Phase 7 Excel, HTML, JSON, and Summary reports generated under {settings.excel_dir.parent}")
    return 0 if deployment_diag.get("passed") and selenium_metrics["pass_rate"] >= 95.0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
