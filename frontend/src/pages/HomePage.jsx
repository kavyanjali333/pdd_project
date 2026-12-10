import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Search,
  ArrowRight,
  ShieldCheck,
  ScanLine,
  Compass,
  Clock,
  CheckCircle2,
  Briefcase,
  GraduationCap,
  Plane,
  Building2,
  ChevronDown,
} from 'lucide-react';
import api from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CountryFlag from '../components/CountryFlag';
import HeroIllustration from '../components/HeroIllustration';
import LoadingSpinner from '../components/LoadingSpinner';

const SERVICES = [
  {
    icon: Plane,
    title: 'Tourist Visas',
    desc: 'Structured itineraries, bank statement checklists, and fast e-Visa or Schengen readiness.',
    category: 'Tourist',
  },
  {
    icon: GraduationCap,
    title: 'Student Visas',
    desc: 'University offer (I-20, CAS, LOA, CoE), financial proof, and study permit guidance.',
    category: 'Student',
  },
  {
    icon: Building2,
    title: 'Business Visas',
    desc: 'Invitation letters, conference agendas, and employer dispatch document verification.',
    category: 'Business',
  },
  {
    icon: Briefcase,
    title: 'Work Visas',
    desc: 'Employer sponsorship, labor permit checklists, and credential readiness tracking.',
    category: 'Work',
  },
];

const HOME_FAQS = [
  {
    q: 'Does Hassle-Free Visa guarantee embassy approval?',
    a: 'No. No private platform can guarantee visa approval. Our AI OCR and Eligibility tools verify document readability, completeness, and common prerequisites—final decisions always rest with the official embassy or immigration authority.',
  },
  {
    q: 'How does the AI Document Verification (OCR) work?',
    a: 'When you upload a passport, photo, or bank statement, our Python OpenCV & Tesseract OCR service checks image sharpness, brightness, and visible text fields such as expiry dates or required keywords, flagging issues before you submit.',
  },
  {
    q: 'Are government fees and service fees shown separately?',
    a: 'Yes. Every visa page and payment checkout clearly separates estimated government visa fees from our platform assistance fee.',
  },
];

export default function HomePage() {
  useDocumentTitle('Home');
  const [searchTerm, setSearchTerm] = useState('');
  const [popularCountries, setPopularCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [openFaq, setOpenFaq] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get('/countries?popular=true')
      .then((res) => setPopularCountries((res.data.countries || []).slice(0, 8)))
      .catch(() => setPopularCountries([]))
      .finally(() => setLoading(false));
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    navigate(`/countries${searchTerm.trim() ? `?search=${encodeURIComponent(searchTerm.trim())}` : ''}`);
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-skybrand-50 via-white to-white pt-12 pb-20 lg:pt-20">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-skybrand-200 bg-white px-3.5 py-1.5 text-xs font-bold text-skybrand-700 shadow-xs">
              <ShieldCheck className="h-4 w-4 text-skybrand-600" />
              AI-Powered Visa Readiness &amp; Application Tracking
            </span>
            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
              Navigate Global Visas with{' '}
              <span className="text-skybrand-600">Clarity &amp; Confidence</span>
            </h1>
            <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
              Compare 15+ destinations, check your eligibility readiness score, pre-verify
              passports &amp; bank statements with AI OCR, and track every stage from Draft to
              Completed.
            </p>

            {/* Destination Search */}
            <form
              onSubmit={handleHeroSearch}
              className="mt-8 flex flex-col gap-2.5 rounded-2xl border border-slate-200 bg-white p-2 shadow-card sm:flex-row sm:items-center"
            >
              <div className="relative flex-1">
                <Search className="absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Search destination (e.g., Japan, Germany, USA, Canada)..."
                  className="w-full rounded-xl py-3 pl-11 pr-4 text-sm text-navy-900 placeholder-slate-400 focus:outline-none"
                />
              </div>
              <button type="submit" className="btn-primary py-3 px-6">
                Explore Visas <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
              <Link to="/eligibility" className="font-semibold text-skybrand-700 hover:underline">
                Check Visa Readiness Score &rarr;
              </Link>
              <span className="text-slate-300">|</span>
              <Link to="/compare" className="font-semibold text-navy-800 hover:underline">
                Compare Destinations &rarr;
              </Link>
            </div>
          </div>

          <HeroIllustration />
        </div>
      </section>

      {/* Popular Countries */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
              Popular Destinations
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
              Explore Top Visa Countries
            </h2>
          </div>
          <Link to="/countries" className="btn-secondary">
            View All Destinations <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner label="Loading destination catalog..." />
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {popularCountries.map((c) => (
              <Link
                key={c._id}
                to={`/countries/${c.slug}`}
                className="card-surface group flex flex-col justify-between p-5 transition hover:-translate-y-1 hover:border-skybrand-300 hover:shadow-elevated"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <CountryFlag isoCode={c.isoCode} name={c.name} className="h-8 w-12" />
                    <span className="rounded-full bg-skybrand-50 px-2.5 py-1 text-[11px] font-semibold text-skybrand-700">
                      {c.region}
                    </span>
                  </div>
                  <h3 className="mt-4 text-lg font-bold text-navy-900 group-hover:text-skybrand-700">
                    {c.name}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {c.description}
                  </p>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-3.5 flex items-center justify-between text-xs">
                  <div>
                    <span className="block text-slate-400">Est. Govt Fee From</span>
                    <span className="font-bold text-navy-900">${c.startingFeeUsd} USD</span>
                  </div>
                  <span className="inline-flex items-center gap-1 font-semibold text-skybrand-600">
                    Details <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Visa Services */}
      <section className="bg-skybrand-50/60 py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
              Visa Services
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
              Tailored Checklists for Every Travel Purpose
            </h2>
            <p className="mt-3 text-sm text-slate-600">
              Whether you are planning a vacation, pursuing a degree, attending business meetings,
              or relocating for work, we organize the exact documents you need.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {SERVICES.map((svc) => (
              <Link
                key={svc.title}
                to={`/countries?category=${svc.category}`}
                className="card-surface p-6 transition hover:-translate-y-1 hover:border-skybrand-300"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-skybrand-400">
                  <svc.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-navy-900">{svc.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{svc.desc}</p>
                <span className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-skybrand-700">
                  Browse {svc.category} Visas <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
              Streamlined Workflow
            </span>
            <h2 className="mt-1 text-2xl font-extrabold text-navy-900 sm:text-3xl">
              How Hassle-Free Visa Works
            </h2>
          </div>
          <Link to="/how-it-works" className="text-sm font-bold text-skybrand-700 hover:underline">
            Explore Full Process &rarr;
          </Link>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {[
            {
              step: '01',
              icon: Compass,
              title: 'Compare & Assess',
              desc: 'Compare destinations side-by-side and run the transparent AI Eligibility Readiness questionnaire.',
            },
            {
              step: '02',
              icon: CheckCircle2,
              title: 'Draft & Submit Form',
              desc: 'Fill in personal, passport, and travel details—save drafts anytime and generate a tracking reference.',
            },
            {
              step: '03',
              icon: ScanLine,
              title: 'AI OCR Pre-Check',
              desc: 'Upload passport, photo, and bank statements for instant readability, expiry, and field verification.',
            },
            {
              step: '04',
              icon: Clock,
              title: 'Track Live Progress',
              desc: 'Follow your 6-stage timeline with real-time coordinator notes, notifications, and fee receipts.',
            },
          ].map((item) => (
            <div key={item.step} className="card-surface relative p-6">
              <span className="text-3xl font-extrabold text-skybrand-100">{item.step}</span>
              <div className="mt-2 flex h-10 w-10 items-center justify-center rounded-xl bg-skybrand-50 text-skybrand-600">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 text-base font-bold text-navy-900">{item.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Benefits & AI Features */}
      <section className="bg-navy-900 py-16 text-white">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-skybrand-400">
              Built for Transparency
            </span>
            <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">
              Why Travelers &amp; Students Choose Hassle-Free Visa
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-300">
              We combine encrypted document handling, Python-powered OCR pre-checks, and honest
              guidance—so you catch missing or blurry paperwork early.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/register" className="btn-sky">
                Create Free Account
              </Link>
              <Link
                to="/eligibility"
                className="inline-flex items-center gap-2 rounded-xl border border-navy-700 bg-navy-800 px-5 py-2.5 text-sm font-semibold text-white hover:bg-navy-700"
              >
                Try AI Readiness Check
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {[
              {
                title: 'AI OCR Readability Check',
                desc: 'Detects blurry scans, low resolution, missing keywords, and <6-month passport validity.',
              },
              {
                title: 'Honest Readiness Score',
                desc: 'Explains missing info and potential concerns without fake approval guarantees.',
              },
              {
                title: 'Separated Fee Estimates',
                desc: 'Government fee estimates and platform service fees are itemized clearly.',
              },
              {
                title: 'Protected Personal Data',
                desc: 'JWT auth, bcrypt hashing, AES-256-GCM passport encryption, and private file access.',
              },
            ].map((b) => (
              <div key={b.title} className="rounded-2xl border border-navy-700 bg-navy-800/70 p-5">
                <h3 className="text-sm font-bold text-skybrand-300">{b.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{b.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ Preview */}
      <section className="mx-auto max-w-4xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-2xl font-extrabold text-navy-900 sm:text-3xl">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Quick answers on how our AI assistance and tracking work.
          </p>
        </div>

        <div className="mt-8 space-y-3">
          {HOME_FAQS.map((item, idx) => (
            <div key={item.q} className="card-surface overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                className="flex w-full items-center justify-between px-5 py-4 text-left text-sm font-bold text-navy-900"
              >
                <span>{item.q}</span>
                <ChevronDown
                  className={`h-4 w-4 text-slate-500 transition ${
                    openFaq === idx ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openFaq === idx && (
                <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                  {item.a}
                </div>
              )}
            </div>
          ))}
        </div>

        <div className="mt-6 text-center">
          <Link to="/faqs" className="text-sm font-bold text-skybrand-700 hover:underline">
            Read All FAQs &rarr;
          </Link>
        </div>
      </section>
    </div>
  );
}
