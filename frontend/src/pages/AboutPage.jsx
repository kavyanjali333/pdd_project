import { Link } from 'react-router-dom';
import { ShieldCheck, Cpu, Eye, Lock, ArrowRight } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function AboutPage() {
  useDocumentTitle('About Us');

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-3xl bg-gradient-to-br from-navy-900 to-navy-800 px-6 py-12 text-white sm:px-12">
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-400">
          About Hassle-Free Visa Assistance
        </span>
        <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">
          Making International Visa Preparation Clear, Accurate, and Stress-Free
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-slate-300">
          Visa checklists can feel scattered and overwhelming. Hassle-Free Visa Assistance unifies
          country requirements, transparent eligibility readiness scoring, AI-powered document
          readability checks, and live application tracking into one modern platform.
        </p>
      </div>

      <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2">
        {[
          {
            icon: Cpu,
            title: 'AI-Assisted, Human-Transparent',
            desc: 'Our Python OCR pipeline and Visa Readiness rules explain exactly why a document needs attention—never hiding behind vague scores or false approval promises.',
          },
          {
            icon: Eye,
            title: 'Honest Official Source Guidance',
            desc: 'Every destination links directly to the official government immigration portal. We clearly label all fees and processing durations as estimates.',
          },
          {
            icon: Lock,
            title: 'Security & Passport Privacy',
            desc: 'Passport numbers are encrypted at rest, masked in UI summaries, and uploaded documents are stored privately with strict owner/admin access controls.',
          },
          {
            icon: ShieldCheck,
            title: 'End-to-End Accountability',
            desc: 'Applicants and administrators share a clear 6-stage timeline with dated status history, coordinator notes, and instant email/in-app notifications.',
          },
        ].map((card) => (
          <div key={card.title} className="card-surface p-6">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-skybrand-50 text-skybrand-600">
              <card.icon className="h-6 w-6" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-navy-900">{card.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">{card.desc}</p>
          </div>
        ))}
      </div>

      <div className="mt-12 card-surface flex flex-col items-center justify-between gap-4 bg-skybrand-50/70 p-8 sm:flex-row">
        <div>
          <h3 className="text-xl font-bold text-navy-900">Ready to explore destinations?</h3>
          <p className="mt-1 text-sm text-slate-600">
            Browse 15+ countries or check your readiness score in under 2 minutes.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link to="/countries" className="btn-primary">
            Explore Countries <ArrowRight className="h-4 w-4" />
          </Link>
          <Link to="/eligibility" className="btn-secondary">
            Check Eligibility
          </Link>
        </div>
      </div>
    </div>
  );
}
