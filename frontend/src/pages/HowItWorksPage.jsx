import { Link } from 'react-router-dom';
import {
  Search,
  Sparkles,
  FileText,
  ScanLine,
  CreditCard,
  CheckCircle2,
  ArrowRight,
} from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { TRACKING_STAGES } from '../components/ApplicationTimeline';

const STEPS = [
  {
    icon: Search,
    title: '1. Research & Compare Countries',
    desc: 'Browse 15+ countries, filter by visa category (Tourist, Student, Business, Work), and compare estimated fees, processing durations, and document checklists side-by-side.',
  },
  {
    icon: Sparkles,
    title: '2. Run AI Eligibility Assessment',
    desc: 'Answer a quick questionnaire about passport validity, travel history, and financial coverage to receive a transparent Visa Readiness Score and identify missing items early.',
  },
  {
    icon: FileText,
    title: '3. Complete & Save Draft Application',
    desc: 'Fill out personal, passport, and travel dates in our multi-step wizard. Save drafts anytime or submit immediately to receive a unique HFV reference number.',
  },
  {
    icon: ScanLine,
    title: '4. AI Document OCR Pre-Check',
    desc: 'Upload your passport bio-data page, biometric photo, bank statements, and invitation/offer letters. Our Python OpenCV + Tesseract OCR checks sharpness, brightness, expiry dates, and key fields.',
  },
  {
    icon: CreditCard,
    title: '5. Transparent Fee Checkout & Receipt',
    desc: 'View estimated government fees and platform service fees separately, complete test-mode checkout via Razorpay without storing raw card numbers, and download your itemized receipt.',
  },
  {
    icon: CheckCircle2,
    title: '6. Track Every Stage Until Completed',
    desc: 'Follow real-time status updates across Draft, Submitted, Under Verification, Documents Required, Processing, and Completed—with coordinator comments and notifications.',
  },
];

export default function HowItWorksPage() {
  useDocumentTitle('How It Works');

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center max-w-2xl mx-auto">
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          Step-by-Step Guide
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900 sm:text-4xl">
          From First Search to Completed Visa Tracking
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          Every stage is designed to reduce paperwork mistakes and keep your documents organized.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {STEPS.map((s) => (
          <div key={s.title} className="card-surface p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-navy-900 text-skybrand-400">
              <s.icon className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-navy-900">{s.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.desc}</p>
          </div>
        ))}
      </div>

      {/* 6-Stage Tracking Preview */}
      <div className="mt-12 card-surface p-6 sm:p-8 bg-skybrand-50/60">
        <h3 className="text-lg font-bold text-navy-900">Our 6-Stage Application Lifecycle</h3>
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {TRACKING_STAGES.map((stage, i) => (
            <div key={stage} className="rounded-xl border border-skybrand-200 bg-white p-3 text-center">
              <span className="text-xs font-extrabold text-skybrand-600">Stage {i + 1}</span>
              <p className="mt-1 text-xs font-bold text-navy-900">{stage}</p>
            </div>
          ))}
        </div>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/countries" className="btn-primary">
            Explore Countries <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/register" className="btn-secondary">
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
