"""Excel, HTML, JSON, and Markdown Summary report generators for Phase 7."""

from __future__ import annotations

import html
import json
from collections import Counter, defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font, PatternFill

HEADER_FILL = PatternFill(start_color="0F294A", end_color="0F294A", fill_type="solid")
HEADER_FONT = Font(color="FFFFFF", bold=True, size=11)
STATUS_FILLS = {
    "PASS": PatternFill(start_color="DCFCE7", end_color="DCFCE7", fill_type="solid"),
    "FAIL": PatternFill(start_color="FEE2E2", end_color="FEE2E2", fill_type="solid"),
    "SKIPPED": PatternFill(start_color="FEF3C7", end_color="FEF3C7", fill_type="solid"),
    "BLOCKED": PatternFill(start_color="E0F2FE", end_color="E0F2FE", fill_type="solid"),
}


def _style_sheet_headers(ws, headers: list[str]) -> None:
    ws.append(headers)
    ws.freeze_panes = "A2"
    for col_idx in range(1, len(headers) + 1):
        cell = ws.cell(row=1, column=col_idx)
        cell.fill = HEADER_FILL
        cell.font = HEADER_FONT
        cell.alignment = Alignment(horizontal="left", vertical="center", wrap_text=True)


def _auto_fit(ws, max_width: int = 55) -> None:
    for col in ws.columns:
        col_letter = col[0].column_letter
        longest = 10
        for cell in col[:250]:
            val = str(cell.value or "")
            longest = max(longest, min(len(val) + 3, max_width))
        ws.column_dimensions[col_letter].width = longest


def _append_case_rows(ws, rows: list[dict[str, Any]], include_full: bool = True) -> None:
    for row_idx, item in enumerate(rows, start=2):
        status = str(item.get("status", "SKIPPED")).upper()
        if include_full:
            values = [
                item.get("test_id", ""),
                item.get("module", ""),
                item.get("test_name", ""),
                status,
                round(float(item.get("duration_ms", 0.0)), 2),
                item.get("priority", "Medium"),
                item.get("preconditions", ""),
                item.get("test_steps", ""),
                item.get("expected_result", ""),
                item.get("actual_result", ""),
                item.get("failure_reason", ""),
                item.get("screenshot", ""),
            ]
            status_col = 4
        else:
            values = [
                item.get("test_id", ""),
                item.get("module", ""),
                item.get("test_name", ""),
                status,
                round(float(item.get("duration_ms", 0.0)), 2),
                item.get("priority", "Medium"),
                item.get("actual_result", ""),
            ]
            status_col = 4

        ws.append(values)
        cell = ws.cell(row=row_idx, column=status_col)
        if status in STATUS_FILLS:
            cell.fill = STATUS_FILLS[status]
            cell.font = Font(bold=True)


def _compute_metrics(results: list[dict[str, Any]]) -> dict[str, Any]:
    total = len(results)
    counts = Counter(str(r.get("status", "SKIPPED")).upper() for r in results)
    passed = counts.get("PASS", 0)
    failed = counts.get("FAIL", 0)
    skipped = counts.get("SKIPPED", 0)
    blocked = counts.get("BLOCKED", 0)
    executed = passed + failed
    total_ms = sum(float(r.get("duration_ms", 0.0)) for r in results)
    pass_rate = round((passed / total * 100.0), 2) if total else 0.0

    by_module: dict[str, dict[str, Any]] = defaultdict(
        lambda: {"total": 0, "pass": 0, "fail": 0, "skipped": 0, "blocked": 0, "duration_ms": 0.0}
    )
    for item in results:
        mod = str(item.get("module", "General"))
        st = str(item.get("status", "SKIPPED")).upper()
        by_module[mod]["total"] += 1
        by_module[mod]["duration_ms"] += float(item.get("duration_ms", 0.0))
        if st == "PASS":
            by_module[mod]["pass"] += 1
        elif st == "FAIL":
            by_module[mod]["fail"] += 1
        elif st == "BLOCKED":
            by_module[mod]["blocked"] += 1
        else:
            by_module[mod]["skipped"] += 1

    module_rows = []
    for mod, stats in by_module.items():
        rate = round((stats["pass"] / stats["total"] * 100.0), 2) if stats["total"] else 0.0
        module_rows.append({"module": mod, "pass_rate": rate, **stats})

    return {
        "total": total,
        "executed": executed,
        "passed": passed,
        "failed": failed,
        "skipped": skipped,
        "blocked": blocked,
        "pass_rate": pass_rate,
        "duration_ms": round(total_ms, 2),
        "duration_seconds": round(total_ms / 1000.0, 2),
        "modules": module_rows,
    }


def write_automation_workbook(
    output_path: Path,
    results: list[dict[str, Any]],
    suite_title: str = "Selenium E2E Automation",
) -> dict[str, Any]:
    """Generate the 6-sheet Excel report required for each test suite."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    metrics = _compute_metrics(results)
    passed_rows = [r for r in results if str(r.get("status", "")).upper() == "PASS"]
    failed_rows = [r for r in results if str(r.get("status", "")).upper() == "FAIL"]
    skipped_rows = [
        r for r in results if str(r.get("status", "")).upper() in {"SKIPPED", "BLOCKED"}
    ]

    wb = Workbook()

    # Sheet 1: Executed Test Cases
    ws1 = wb.active
    ws1.title = "Executed Test Cases"
    _style_sheet_headers(
        ws1,
        [
            "Test ID",
            "Module",
            "Test Name",
            "Status",
            "Execution Time (ms)",
            "Priority",
            "Preconditions",
            "Test Steps",
            "Expected Result",
            "Actual Result",
            "Failure Reason",
            "Screenshot",
        ],
    )
    _append_case_rows(ws1, results, include_full=True)
    _auto_fit(ws1)

    # Sheet 2: Passed Tests
    ws2 = wb.create_sheet("Passed Tests")
    _style_sheet_headers(
        ws2, ["Test ID", "Module", "Test Name", "Status", "Execution Time (ms)", "Priority", "Actual Result"]
    )
    _append_case_rows(ws2, passed_rows, include_full=False)
    _auto_fit(ws2)

    # Sheet 3: Failed Tests
    ws3 = wb.create_sheet("Failed Tests")
    _style_sheet_headers(
        ws3,
        [
            "Test ID",
            "Module",
            "Test Name",
            "Status",
            "Execution Time (ms)",
            "Priority",
            "Preconditions",
            "Test Steps",
            "Expected Result",
            "Actual Result",
            "Failure Reason",
            "Screenshot",
        ],
    )
    _append_case_rows(ws3, failed_rows, include_full=True)
    _auto_fit(ws3)

    # Sheet 4: Skipped Tests
    ws4 = wb.create_sheet("Skipped Tests")
    _style_sheet_headers(
        ws4, ["Test ID", "Module", "Test Name", "Status", "Execution Time (ms)", "Priority", "Actual Result"]
    )
    _append_case_rows(ws4, skipped_rows, include_full=False)
    _auto_fit(ws4)

    # Sheet 5: Execution Metrics
    ws5 = wb.create_sheet("Execution Metrics")
    _style_sheet_headers(ws5, ["Suite / Metric", "Total", "Passed", "Failed", "Skipped", "Blocked", "Pass %", "Duration (s)"])
    ws5.append([
        suite_title,
        metrics["total"],
        metrics["passed"],
        metrics["failed"],
        metrics["skipped"],
        metrics["blocked"],
        f"{metrics['pass_rate']}%",
        metrics["duration_seconds"],
    ])
    ws5.append([])
    ws5.append(["Module", "Total", "Passed", "Failed", "Skipped", "Blocked", "Pass %", "Duration (ms)"])
    for m in metrics["modules"]:
        ws5.append([
            m["module"],
            m["total"],
            m["pass"],
            m["fail"],
            m["skipped"],
            m["blocked"],
            f"{m['pass_rate']}%",
            round(m["duration_ms"], 2),
        ])
    _auto_fit(ws5)

    # Sheet 6: Defect Summary
    ws6 = wb.create_sheet("Defect Summary")
    _style_sheet_headers(ws6, ["Module", "Priority", "Status", "Defect / Block Reason", "Count", "Sample Test ID"])
    defect_groups: dict[tuple[str, str, str, str], list[str]] = defaultdict(list)
    for row in failed_rows + skipped_rows:
        reason = str(row.get("failure_reason") or row.get("actual_result") or "Execution blocked")[:180]
        key = (
            str(row.get("module", "General")),
            str(row.get("priority", "High")),
            str(row.get("status", "FAIL")),
            reason,
        )
        defect_groups[key].append(str(row.get("test_id", "")))
    if not defect_groups:
        ws6.append(["None", "N/A", "PASS", "Zero defects recorded", 0, "-"])
    else:
        for (mod, prio, st, reason), ids in defect_groups.items():
            ws6.append([mod, prio, st, reason, len(ids), ids[0]])
    _auto_fit(ws6)

    wb.save(output_path)
    return metrics


def write_filtered_workbook(output_path: Path, title: str, rows: list[dict[str, Any]]) -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:31]
    _style_sheet_headers(
        ws,
        [
            "Test ID",
            "Module",
            "Test Name",
            "Status",
            "Execution Time (ms)",
            "Priority",
            "Preconditions",
            "Test Steps",
            "Expected Result",
            "Actual Result",
            "Failure Reason",
            "Screenshot",
        ],
    )
    _append_case_rows(ws, rows, include_full=True)
    _auto_fit(ws)
    wb.save(output_path)


def write_summary_workbook(output_path: Path, suite_summaries: dict[str, dict[str, Any]]) -> None:
    wb = Workbook()
    ws = wb.active
    ws.title = "All Suites Summary"
    _style_sheet_headers(
        ws,
        ["Suite", "Total Cases", "Executed", "Passed", "Failed", "Skipped", "Blocked", "Pass %", "Duration (s)", "Report File"],
    )
    for suite_name, info in suite_summaries.items():
        m = info["metrics"]
        ws.append([
            suite_name,
            m["total"],
            m["executed"],
            m["passed"],
            m["failed"],
            m["skipped"],
            m["blocked"],
            f"{m['pass_rate']}%",
            m["duration_seconds"],
            info.get("excel_file", ""),
        ])
    _auto_fit(ws)
    wb.save(output_path)


def generate_html_reports(
    html_dir: Path,
    base_url: str,
    selenium_results: list[dict[str, Any]],
    selenium_metrics: dict[str, Any],
    suite_summaries: dict[str, dict[str, Any]],
    executed_at: str,
) -> None:
    html_dir.mkdir(parents=True, exist_ok=True)
    failed_items = [r for r in selenium_results if str(r.get("status", "")).upper() in {"FAIL", "BLOCKED"}][:50]

    failure_rows_html = "".join(
        f"""
        <tr>
          <td>{html.escape(str(item.get('test_id', '')))}</td>
          <td>{html.escape(str(item.get('module', '')))}</td>
          <td>{html.escape(str(item.get('test_name', '')))}</td>
          <td><span class="badge badge-{str(item.get('status', 'FAIL')).lower()}">{html.escape(str(item.get('status', '')))}</span></td>
          <td>{html.escape(str(item.get('failure_reason') or item.get('actual_result', '')))}</td>
          <td>{f'<a href="../Screenshots/{html.escape(Path(item["screenshot"]).name)}">View Screenshot</a>' if item.get('screenshot') else '-'}</td>
        </tr>
        """
        for item in failed_items
    ) or '<tr><td colspan="6">No failures recorded.</td></tr>'

    module_rows_html = "".join(
        f"""
        <tr>
          <td>{html.escape(m['module'])}</td>
          <td>{m['total']}</td>
          <td>{m['pass']}</td>
          <td>{m['fail']}</td>
          <td>{m['skipped'] + m['blocked']}</td>
          <td>{m['pass_rate']}%</td>
        </tr>
        """
        for m in selenium_metrics["modules"]
    )

    execution_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Phase 7 Live E2E Execution Report</title>
  <style>
    body {{ font-family: Segoe UI, Arial, sans-serif; margin: 24px; background: #f8fafc; color: #0f294a; }}
    .card {{ background: #fff; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 1px 4px rgba(15,41,74,0.08); }}
    .kpis {{ display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 12px; }}
    .kpi {{ background: #f1f5f9; border-radius: 10px; padding: 14px; }}
    .kpi h3 {{ margin: 0; font-size: 12px; text-transform: uppercase; color: #475569; }}
    .kpi p {{ margin: 6px 0 0; font-size: 24px; font-weight: 700; }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 12px; }}
    th, td {{ border-bottom: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 13px; }}
    th {{ background: #0f294a; color: #fff; }}
    .badge {{ padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; }}
    .badge-pass {{ background: #dcfce7; color: #166534; }}
    .badge-fail {{ background: #fee2e2; color: #991b1b; }}
    .badge-blocked {{ background: #e0f2fe; color: #075985; }}
    .badge-skipped {{ background: #fef3c7; color: #92400e; }}
  </style>
</head>
<body>
  <div class="card">
    <h1>Live GitHub Pages Selenium E2E Execution Report</h1>
    <p><strong>Target BASE_URL:</strong> {html.escape(base_url)} | <strong>Executed:</strong> {html.escape(executed_at)}</p>
    <div class="kpis">
      <div class="kpi"><h3>Total Tests</h3><p>{selenium_metrics['total']}</p></div>
      <div class="kpi"><h3>Passed</h3><p>{selenium_metrics['passed']}</p></div>
      <div class="kpi"><h3>Failed</h3><p>{selenium_metrics['failed']}</p></div>
      <div class="kpi"><h3>Skipped / Blocked</h3><p>{selenium_metrics['skipped'] + selenium_metrics['blocked']}</p></div>
      <div class="kpi"><h3>Success Rate</h3><p>{selenium_metrics['pass_rate']}%</p></div>
      <div class="kpi"><h3>Duration</h3><p>{selenium_metrics['duration_seconds']}s</p></div>
    </div>
  </div>
  <div class="card">
    <h2>Module Breakdown</h2>
    <table>
      <thead><tr><th>Module</th><th>Total</th><th>Passed</th><th>Failed</th><th>Skipped/Blocked</th><th>Pass Rate</th></tr></thead>
      <tbody>{module_rows_html}</tbody>
    </table>
  </div>
  <div class="card">
    <h2>Failure &amp; Blocked Details (Top 50)</h2>
    <table>
      <thead><tr><th>Test ID</th><th>Module</th><th>Test Name</th><th>Status</th><th>Reason</th><th>Screenshot</th></tr></thead>
      <tbody>{failure_rows_html}</tbody>
    </table>
  </div>
</body>
</html>"""
    (html_dir / "execution-report.html").write_text(execution_html, encoding="utf-8")

    # Dashboard HTML across all suites + module bar chart
    bars_svg = []
    for idx, (suite_name, info) in enumerate(suite_summaries.items()):
        m = info["metrics"]
        y = idx * 42 + 10
        width = max(4, int(m["pass_rate"] * 3.8))
        color = "#16a34a" if m["pass_rate"] >= 95 else ("#d97706" if m["pass_rate"] > 0 else "#dc2626")
        bars_svg.append(
            f'<text x="0" y="{y + 18}" font-size="12" fill="#0f294a" font-weight="600">{html.escape(suite_name)}</text>'
            f'<rect x="190" y="{y + 4}" width="380" height="20" rx="6" fill="#e2e8f0" />'
            f'<rect x="190" y="{y + 4}" width="{width}" height="20" rx="6" fill="{color}" />'
            f'<text x="580" y="{y + 18}" font-size="12" fill="#0f294a">{m["pass_rate"]}% ({m["passed"]}/{m["total"]})</text>'
        )

    suite_rows_html = "".join(
        f"""
        <tr>
          <td>{html.escape(name)}</td>
          <td>{info['metrics']['total']}</td>
          <td>{info['metrics']['passed']}</td>
          <td>{info['metrics']['failed']}</td>
          <td>{info['metrics']['skipped'] + info['metrics']['blocked']}</td>
          <td>{info['metrics']['pass_rate']}%</td>
          <td>{info['metrics']['duration_seconds']}s</td>
          <td>{html.escape(info['excel_file'])}</td>
        </tr>
        """
        for name, info in suite_summaries.items()
    )

    dashboard_html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Phase 7 Multi-Suite Quality Dashboard</title>
  <style>
    body {{ font-family: Segoe UI, Arial, sans-serif; margin: 24px; background: #f8fafc; color: #0f294a; }}
    .card {{ background: #fff; border-radius: 12px; padding: 20px; margin-bottom: 20px; box-shadow: 0 1px 4px rgba(15,41,74,0.08); }}
    table {{ width: 100%; border-collapse: collapse; margin-top: 12px; }}
    th, td {{ border-bottom: 1px solid #e2e8f0; padding: 10px; text-align: left; font-size: 13px; }}
    th {{ background: #0f294a; color: #fff; }}
  </style>
</head>
<body>
  <div class="card">
    <h1>Phase 7 CI/CD Multi-Suite Quality Dashboard</h1>
    <p><strong>Live Target:</strong> {html.escape(base_url)} | <strong>Timestamp:</strong> {html.escape(executed_at)}</p>
    <svg width="740" height="{max(120, len(suite_summaries) * 45 + 20)}">{''.join(bars_svg)}</svg>
  </div>
  <div class="card">
    <h2>Suite-by-Suite Execution Matrix (300+ Cases Per Suite)</h2>
    <table>
      <thead><tr><th>Suite</th><th>Total</th><th>Passed</th><th>Failed</th><th>Skipped/Blocked</th><th>Pass Rate</th><th>Duration</th><th>Excel Workbook</th></tr></thead>
      <tbody>{suite_rows_html}</tbody>
    </table>
  </div>
</body>
</html>"""
    (html_dir / "dashboard.html").write_text(dashboard_html, encoding="utf-8")


def write_json_and_summary(
    json_dir: Path,
    summary_dir: Path,
    base_url: str,
    build_status: str,
    deploy_status: str,
    selenium_results: list[dict[str, Any]],
    selenium_metrics: dict[str, Any],
    suite_summaries: dict[str, dict[str, Any]],
    executed_at: str,
) -> dict[str, Any]:
    json_dir.mkdir(parents=True, exist_ok=True)
    summary_dir.mkdir(parents=True, exist_ok=True)

    payload = {
        "executionDate": executed_at,
        "baseUrl": base_url,
        "buildStatus": build_status,
        "deploymentStatus": deploy_status,
        "seleniumMetrics": selenium_metrics,
        "suites": {name: {"metrics": info["metrics"], "excelFile": info["excel_file"]} for name, info in suite_summaries.items()},
        "seleniumResults": selenium_results,
    }
    (json_dir / "execution-results.json").write_text(json.dumps(payload, indent=2), encoding="utf-8")

    top_passing = sorted(selenium_metrics["modules"], key=lambda m: m["pass_rate"], reverse=True)[:5]
    top_failed = sorted(
        [m for m in selenium_metrics["modules"] if m["fail"] > 0 or m["blocked"] > 0],
        key=lambda m: (m["fail"] + m["blocked"]),
        reverse=True,
    )[:5]
    failed_samples = [
        r for r in selenium_results if str(r.get("status", "")).upper() in {"FAIL", "BLOCKED"}
    ][:15]

    lines = [
        "# Live GitHub Pages E2E Execution Summary",
        "",
        f"Deployment URL: {base_url}",
        f"Execution Date: {executed_at}",
        f"Build Status: {build_status}",
        f"Deployment Status: {deploy_status}",
        "",
        f"Total Test Cases: {selenium_metrics['total']}",
        f"Executed: {selenium_metrics['executed']}",
        f"Passed: {selenium_metrics['passed']}",
        f"Failed: {selenium_metrics['failed']}",
        f"Skipped / Blocked: {selenium_metrics['skipped'] + selenium_metrics['blocked']}",
        f"Pass Percentage: {selenium_metrics['pass_rate']}%",
        f"Execution Duration: {selenium_metrics['duration_seconds']}s",
        "",
        "## Top Failed / Blocked Modules",
    ]
    if top_failed:
        for mod in top_failed:
            lines.append(f"- {mod['module']}: {mod['fail']} failed, {mod['blocked']} blocked ({mod['pass_rate']}% pass)")
    else:
        lines.append("- None")

    lines.extend(["", "## Sample Failed / Blocked Tests"])
    if failed_samples:
        for item in failed_samples:
            lines.append(f"- {item['test_id']} | {item['test_name']} | {item.get('failure_reason') or item.get('actual_result')}")
    else:
        lines.append("- None")

    lines.extend(["", "## Top Passing Modules"])
    for mod in top_passing:
        lines.append(f"- {mod['module']}: {mod['pass_rate']}% ({mod['pass']}/{mod['total']})")

    lines.extend(["", "## All Test Suites Summary (300+ Cases Each)"])
    lines.append("| Suite | Total | Passed | Failed | Skipped/Blocked | Pass % | Excel Report |")
    lines.append("| :--- | ---: | ---: | ---: | ---: | ---: | :--- |")
    for name, info in suite_summaries.items():
        m = info["metrics"]
        lines.append(
            f"| {name} | {m['total']} | {m['passed']} | {m['failed']} | {m['skipped'] + m['blocked']} | {m['pass_rate']}% | {info['excel_file']} |"
        )

    lines.extend([
        "",
        "## Artifacts Generated",
        "- ✓ Excel Reports (`Test Results/Excel/`)",
        "- ✓ HTML Reports (`Test Results/HTML/execution-report.html`, `dashboard.html`)",
        "- ✓ Screenshots (`Test Results/Screenshots/`)",
        "- ✓ Logs (`Test Results/Logs/execution.log`)",
        "- ✓ JSON Results (`Test Results/JSON/execution-results.json`)",
    ])

    (summary_dir / "summary.md").write_text("\n".join(lines), encoding="utf-8")
    return payload
