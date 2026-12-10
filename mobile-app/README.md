# Hassle-Free Visa Assistance — Mobile App (React Native + Expo)

Cross-platform Android & iOS mobile app matching the **Hassle-Free Visa Assistance** web application and connected directly to the existing Node.js/Express + MongoDB + Python OCR backend.

---

## Features Included
- **Home & Discovery:** Hero search, Visa Categories (`Tourist`, `Student`, `Business`, `Work`), Popular Countries, About/FAQs/Contact Us.
- **Countries & Details:** Search & filter 15+ destinations, authentic country flags, document requirements checklist, separated fee estimates, official portal links, and side-by-side **Compare Countries**.
- **AI Tools:** **AI Visa Assistant Chatbot** (with Demo KB vs Real AI badges + official portal links) and **Eligibility Readiness Assessment**.
- **Applicant Workspace:** Register/Login, **Dashboard** (stats, 6-stage tracking progress bar, OCR checks, notifications), **Multi-Step Visa Application Wizard**, **6-Stage Tracking Timeline**, **AI Document Verification** (upload PDF/JPG/PNG or scan directly with your phone camera), **Test Payment Checkout & Receipts**, and **Profile Management**.
- **Admin Console:** Overview KPIs, update application statuses across all 6 stages, enable/disable users, and inspect countries.

---

## Running the Mobile App

### 1. Start the Backend & OCR Service First
In separate PowerShell terminals:
```powershell
# Terminal 1: Python OCR Service
cd "C:\Users\L E N O V O\pdd_project\ocr-service"
python server.py

# Terminal 2: Backend API + Embedded MongoDB
$env:PATH = "$env:LOCALAPPDATA\Programs\nodejs;$env:PATH"
cd "C:\Users\L E N O V O\pdd_project\backend"
npm.cmd run dev:standalone
```

### 2. Configure API URL (`mobile-app/.env`)
`mobile-app/.env` is pre-set to your PC's Wi-Fi IP (`http://192.168.1.3:5000/api`) for **Expo Go on a physical phone** on the same Wi-Fi.
- If using **Android Emulator**, change it to: `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api`
- If using **iOS Simulator**, change it to: `EXPO_PUBLIC_API_URL=http://localhost:5000/api`

### 3. Install Dependencies & Start Expo
```powershell
$env:PATH = "$env:LOCALAPPDATA\Programs\nodejs;$env:PATH"
cd "C:\Users\L E N O V O\pdd_project\mobile-app"
npm.cmd install
npm.cmd start
```
Scan the QR code with the **Expo Go** app on Android/iOS (or press `a` for Android Emulator / `w` for web preview).
