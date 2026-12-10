# Hassle-Free Visa Assistance

**AI-Based Visa Guidance, Document Verification, and Application Tracking Web Application**

Hassle-Free Visa Assistance is a responsive full-stack web application built with **React + Tailwind CSS**, **Node.js + Express.js**, **MongoDB + Mongoose**, and a **Python OpenCV / Tesseract OCR** microservice. It helps travelers, students, and professionals research destinations, compare visa options, assess eligibility readiness, pre-verify documents with OCR, pay in Razorpay test mode, and track applications across a 6-stage lifecycle.

---

## Key Features

- **Public Pages & Destination Catalog:** Home, About Us, Countries (15 seeded destinations: USA, UK, Canada, Australia, Germany, France, Italy, Japan, Singapore, UAE, New Zealand, Switzerland, Spain, South Korea, Ireland), Visa Categories, Visa Details, How It Works, Contact Us, FAQs, Register, Login, and AI Visa Guide (`/assistant`).
- **Country Comparison:** Side-by-side comparison table (up to 4 countries) for estimated fees, processing days, validity, and document checklists.
- **AI Visa Eligibility Assessment:** Transparent rule-based questionnaire returning a 0–100 Visa Readiness Score, factor breakdown, missing information, potential concerns, and an explicit non-guarantee disclaimer.
- **AI Document Verification (Python OCR):** Analyzes uploaded Passports, Photographs, Bank Statements, Invitation Letters, and supporting PDFs/images for sharpness, brightness, resolution, frontal face visibility, expiry dates, and key fields (`Verified`, `Needs Correction`, `Missing Information`).
- **AI Visa Chatbot:** Floating widget and dedicated `/assistant` page backed by Gemini / OpenAI API when configured, or a clearly labelled **Demo Knowledge Base Mode** powered by live MongoDB records.
- **Visa Application & 6-Stage Tracking:** Multi-step wizard (`Draft`, `Submitted`, `Under Verification`, `Documents Required`, `Processing`, `Completed`) with unique `HFV-YYYY-XXXXXX` reference numbers, dated status history, and coordinator notes.
- **Razorpay Test Mode Payments:** Separates estimated government fees from service fees, generates printable receipts (`RCP-YYYY-XXXXXX`), and never collects or stores raw card details.
- **User & Admin Dashboards:** Role-based access control (`user` / `admin`), Recharts analytics charts, user/country/visa/requirement CRUD, application review modal with document inspection, status updates, payment management, and Nodemailer + in-app notifications.

---

## Project Structure

```text
pdd_project/
├── .env.example
├── docker-compose.yml
├── render.yaml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── .env.example
│   ├── .env.production.example
│   ├── package.json
│   ├── src/
│   │   ├── config/          # env validation & MongoDB connection
│   │   ├── controllers/     # REST API handlers
│   │   ├── middleware/      # JWT auth, RBAC, rate limits, multer + magic-byte validation
│   │   ├── models/          # 9 Mongoose collections
│   │   ├── routes/          # Express routers
│   │   ├── seed/            # 15-country catalog + dev-only demo seeder
│   │   ├── services/        # OCR client, Chatbot, Eligibility, Email, Storage, Payments
│   │   ├── utils/           # AES-256-GCM encryption & identifier masking
│   │   ├── app.js
│   │   ├── devStandalone.js # Local dev runner with embedded persistent MongoDB
│   │   └── server.js        # Production entry point (requires MONGODB_URI & strong secrets)
│   └── tests/               # Node test + Supertest + mongodb-memory-server API tests
├── frontend/
│   ├── vercel.json          # Vercel SPA rewrite + security headers
│   ├── public/_redirects    # Static SPA fallback
│   ├── .env.example
│   ├── .env.production.example
│   ├── package.json
│   ├── vite.config.js       # Chunk splitting (vendor-react, vendor-charts, vendor-icons)
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── pages/           # Lazy-loaded secondary/dashboard pages
│   │   ├── services/
│   │   └── tests/           # Vitest + React Testing Library UI suite
└── ocr-service/
    ├── Dockerfile           # Python 3.11 + tesseract-ocr + OpenCV runtime libs
    ├── .env.example
    ├── requirements.txt
    ├── ocr_engine.py
    ├── server.py
    └── test_ocr.py
```

---

## Local Development Setup

### Prerequisites
- **Node.js 18+ LTS** (`22 LTS` recommended)
- **Python 3.10+**
- **MongoDB** (optional locally when using `npm run dev:standalone`, which runs embedded persistent MongoDB in `backend/data/db`; required for `npm run dev` / `npm start`)
- **Tesseract OCR** (optional locally; installed automatically inside `ocr-service/Dockerfile` for cloud deployment)

### 1. Copy Environment Files
```powershell
Copy-Item backend\.env.example backend\.env
Copy-Item frontend\.env.example frontend\.env
Copy-Item ocr-service\.env.example ocr-service\.env
```

### 2. Run Each Service Locally (3 Terminals)
```powershell
# Terminal 1: Python OCR Service (port 8000)
cd ocr-service
pip install -r requirements.txt
python server.py

# Terminal 2: Express Backend + Embedded Persistent MongoDB (port 5000)
cd backend
npm.cmd install
npm.cmd run dev:standalone
# Or with an external MongoDB instance:
# npm.cmd run seed
# npm.cmd run dev

# Terminal 3: React Frontend (port 5173)
cd frontend
npm.cmd install
npm.cmd run dev -- --port 5173
```

Open **http://localhost:5173**.

### Seeded Development Accounts (`NODE_ENV !== 'production'` only)
- **Admin:** `admin@hasslefreevisa.local` / `AdminVisa@123`
- **Applicant:** `demo@hasslefreevisa.local` / `DemoUser@123`

*(These accounts and login quick-fill buttons are disabled in `NODE_ENV=production` builds and servers.)*

---

## Running Tests & Production Build

```powershell
# Python OCR unit tests
python -m unittest discover -s ocr-service -p "test_*.py" -v

# Backend API & security integration tests
cd backend; npm.cmd test

# Frontend UI tests & optimized production bundle
cd frontend; npm.cmd test; npm.cmd run build
```

---

## Online Deployment Guide (MongoDB Atlas + Render + Vercel / Docker)

### Step 1: MongoDB Atlas
1. Create a free M0 cluster on [MongoDB Atlas](https://www.mongodb.com/atlas).
2. Create a database user with read/write permissions and allow network access from your backend host (or `0.0.0.0/0` with strong credentials).
3. Copy your SRV connection string into `MONGODB_URI`.

### Step 2: Deploy OCR & Backend (`render.yaml` or Docker)
- **Option A — Render Blueprint (`render.yaml`):**
  1. Connect your repository in Render → **New Blueprint Instance** (uses root `render.yaml`).
  2. `hassle-free-visa-ocr` builds `ocr-service/Dockerfile` with `tesseract-ocr` pre-installed.
  3. On `hassle-free-visa-backend` (`NODE_ENV=production`), set:
     - `MONGODB_URI` (your Atlas SRV URI)
     - `CLIENT_URL` (your Vercel URL, e.g., `https://your-app.vercel.app`)
     - `OCR_SERVICE_URL` (the public/internal URL of `hassle-free-visa-ocr`)
     - `OCR_API_KEY` (set the **same** random secret on both `hassle-free-visa-ocr` and `hassle-free-visa-backend`)
     - `OCR_TIMEOUT_MS=45000` (configured in `render.yaml` to absorb free-tier cold starts)
     - `JWT_SECRET` & `ENCRYPTION_KEY` (auto-generated by Render or >= 32 random chars)
     - `ADMIN_SEED_EMAIL` & `ADMIN_SEED_PASSWORD` (min 12 chars, optional initial admin bootstrap)
     - `STORAGE_DRIVER=cloudinary` + `CLOUDINARY_*` (required when `STORAGE_DRIVER=cloudinary` in production; documents are streamed securely server-side via short-lived signed URLs)
     - Optional: `GEMINI_API_KEY` / `OPENAI_API_KEY`, `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET`, and `SMTP_*`.
- **Option B — Full Docker Stack (`docker-compose.yml`):**
  ```bash
  JWT_SECRET=$(openssl rand -hex 32) ENCRYPTION_KEY=$(openssl rand -hex 24) docker compose up --build -d
  ```

### Step 3: Deploy Frontend to Vercel
1. Import the repository in [Vercel](https://vercel.com) with **Root Directory** set to `frontend`.
2. Add environment variable from `frontend/.env.production.example`:
   - `VITE_API_BASE_URL=https://your-backend-service.onrender.com/api`
   - Leave `VITE_ENABLE_DEMO_LOGIN=false` (or unset) so demo login shortcuts are excluded.
3. Deploy — `frontend/vercel.json` handles SPA client-side routing (`/(.*) -> /index.html`) and security headers.

---

## Production Security Guarantees
- Startup fails fast if `NODE_ENV=production` lacks a strong unique `JWT_SECRET`, `ENCRYPTION_KEY`, or `MONGODB_URI`.
- Hardcoded demo users and sample passport records are **never** seeded when `NODE_ENV=production`.
- Demo login quick-fill buttons are stripped from `vite build` production bundles.
- `app.set('trust proxy', 1)` ensures accurate IP rate limiting behind reverse proxies.
- Passwords use `bcryptjs` (12 salt rounds), passport numbers use AES-256-GCM encryption at rest, raw card numbers are never collected, and uploaded documents require authenticated owner/admin authorization to download.

---

## Firebase Integration (`haevisa-8de43`) — Web + Android + Backend

* **Firebase Auth + Role Security:** Web (`frontend/src/services/firebaseClient.js`) and Android (`EasyVisaAndroid`) authenticate with the same Firebase Authentication project (`haevisa-8de43`), exchanging verified Firebase ID tokens via `POST /api/auth/firebase-session`. MongoDB remains the authoritative database for user roles (`user` / `admin`) and all visa application/payment/OCR records.
* **Cloud Firestore Real-Time Sync:** Syncs user profile fields, notification preferences, and notification feed (`users/{uid}`, `users/{uid}/notifications`, `users/{uid}/deviceTokens`). Security rules and indexes live in [firestore.rules](file:///C:/Users/L%20E%20N%20O%20V%20O/pdd_project/firebase/firestore.rules) and [firestore.indexes.json](file:///C:/Users/L%20E%20N%20O%20V%20O/pdd_project/firebase/firestore.indexes.json).
* **Firebase Cloud Messaging (FCM):** Push notifications are triggered server-side via Firebase Admin SDK (`backend/src/services/firebaseService.js`) with token deduplication and multi-device cleanup for Web Push (`public/firebase-messaging-sw.js`) and Android (`EasyVisaMessagingService`).
* **Document Privacy Preserved:** Sensitive passports and bank statements continue using authenticated backend storage (`local` or signed `cloudinary` streaming) and Android AES-encrypted local storage rather than public buckets.
* **Required Local Credentials (Never Commit to Git):**
  1. Backend Admin SDK: download Service Account JSON from Firebase Console → *Project settings → Service accounts* → save to `backend/secrets/firebase-service-account.json`.
  2. Web Push: copy Web Push certificate **VAPID key** into `frontend/.env` (`VITE_FIREBASE_VAPID_KEY`).
  3. Android SDK: download `google-services.json` (`com.easyvisa.android`) → save to `C:\visa _assistance\EasyVisaAndroid\app\google-services.json`.
