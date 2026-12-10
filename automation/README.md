# Phase 7 — CI/CD GitHub Pages Deployment & Live E2E Testing Guide

## 1. Folder Structure

```text
.github/workflows/deploy-and-test.yml   # 13-stage build, Pages deploy, verify, E2E, Excel/HTML, artifact & summary pipeline
automation/
├── config/settings.py                  # BASE_URL validator (strictly forbids localhost / 127.0.0.1)
├── drivers/driver_factory.py           # Headless Chrome + console log capture + responsive viewports
├── pages/                              # Page Object Model (BasePage, HomePage, VisaPortalPages, AuthPage)
├── suites/
│   ├── selenium_suite.py               # 470 Selenium E2E cases across 14 categories
│   ├── appium_suite.py                 # 300 Android Appium cases + ADB/Appium preflight check
│   ├── unit_suite.py                   # 300 real unit checks (OCR + Vitest + Node API + Python unit vectors)
│   ├── load_suite.py                   # 300 concurrent HTTP load/latency requests against BASE_URL
│   ├── validation_suite.py             # 300 email, passport, password, & Python OCR readability validation checks
│   ├── vulnerability_suite.py          # 300 Firestore rules, auth, encryption, injection, & leak scan checks
│   └── deploy_suite.py                 # 300 CI/CD build/config + live endpoint checks
├── tests/                              # Executable pytest Selenium POM test suite
├── utils/                              # DeploymentVerifier, Reporters (Excel/HTML/JSON/Summary), HistoryTracker, QualityGate
└── requirements.txt
Test Results/
├── Excel/                              # Automation_Test_Report.xlsx, Passed/Failed/Summary, + 6 300-case workbooks
├── HTML/                               # execution-report.html, dashboard.html
├── Screenshots/                        # Failure & verification PNGs
├── Logs/                               # execution.log
├── JSON/                               # execution-results.json & deployment-verification.json
├── Summary/                            # summary.md
└── History/                            # execution-history.jsonl & execution-history.csv
```

---

## 2. GitHub Repository & Pages Configuration (One-Time Setup)

1. Open your GitHub repository → **Settings → Pages**:
   * **Source:** Select **GitHub Actions** *(do not use "Deploy from a branch")*.
2. **Settings → Actions → General → Workflow permissions**:
   * Select **Read and write permissions** (the workflow also explicitly requests `contents: read`, `pages: write`, `id-token: write`, `actions: read`).
3. **Settings → Environments → `github-pages`**:
   * Allow branch **`main`** under *Deployment branches and tags*.
4. **Repository Variables (Optional, Settings → Secrets and variables → Actions → Variables):**
   * `VITE_API_BASE_URL` — your deployed backend URL (e.g., `https://your-backend.onrender.com/api`).
   * `LIVE_API_URL` — optional backend health URL for API monitoring.

---

## 3. Running Locally (Strictly Against Live URL)

> `automation/config/settings.py` blocks `localhost`, `127.0.0.1`, and `.local` URLs so Selenium never accidentally runs against local dev servers.

```powershell
pip install -r automation/requirements.txt
$env:BASE_URL = "https://kavyanjali333.github.io/pdd_project/"
python automation/run_all_suites.py --base-url "https://kavyanjali333.github.io/pdd_project/" --parallel 4
```

Run standalone pytest against the live GitHub Pages URL:
```powershell
pytest automation/tests --base-url="https://kavyanjali333.github.io/pdd_project/"
```

Run Appium mobile tests (requires Android SDK, USB device attached via `adb devices`, and local Appium server running on `127.0.0.1:4723`):
```powershell
npm install -g appium
appium driver install uiautomator2
appium
```

---

## 4. Troubleshooting Guide

* **Live Deployment Returns HTTP 404:** Confirm GitHub **Settings → Pages → Source** is set to **GitHub Actions** and the **Build, Analyze & Deploy to GitHub Pages** job succeeded on `main`.
* **Blank White Page on GitHub Pages Subpath:** Verify `frontend/vite.config.js` receives `VITE_BASE_PATH=/pdd_project/` and `dist/index.html` is copied to `dist/404.html`.
* **Quality Gate Fails (< 95% Pass Rate):** Inspect `Test Results/Excel/Failed_Test_Cases.xlsx`, `Test Results/HTML/execution-report.html`, and PNG screenshots inside `Test Results/Screenshots/`.
* **Appium Shows `BLOCKED`:** Ensure `adb devices` lists `device`, Android SDK `ANDROID_HOME` is configured, and `appium` is running at `http://127.0.0.1:4723`.
