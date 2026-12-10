import { ShieldCheck, Sparkles, Globe2, FileCheck2 } from 'lucide-react';

export default function HeroIllustration() {
  return (
    <div className="relative mx-auto w-full max-w-lg">
      {/* Ambient glow */}
      <div className="absolute -inset-4 rounded-3xl bg-gradient-to-tr from-skybrand-200/60 via-skybrand-100/40 to-white blur-2xl" />

      <div className="relative rounded-3xl border border-skybrand-100 bg-white/95 p-6 shadow-elevated backdrop-blur">
        {/* Top bar */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-navy-900 text-white">
              <Globe2 className="h-6 w-6 text-skybrand-400" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-skybrand-600">
                Smart Visa Readiness
              </p>
              <p className="text-sm font-bold text-navy-900">Passport &amp; Document Pre-Check</p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
            <ShieldCheck className="h-3.5 w-3.5" /> Verified Format
          </span>
        </div>

        {/* Simulated passport + itinerary visual */}
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-2xl bg-gradient-to-br from-navy-900 to-navy-700 p-4 text-white shadow-md">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-skybrand-200">
                E-Passport Scan
              </span>
              <Sparkles className="h-4 w-4 text-skybrand-400" />
            </div>
            <div className="mt-4 space-y-2">
              <div className="h-2.5 w-24 rounded-full bg-white/25" />
              <div className="h-2 w-32 rounded-full bg-white/15" />
            </div>
            <div className="mt-6 rounded-xl bg-white/10 p-2.5 text-xs">
              <p className="text-skybrand-200">OCR Readability Score</p>
              <p className="mt-0.5 text-base font-bold text-white">94% • Clear MRZ</p>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-skybrand-100 bg-skybrand-50/70 p-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-semibold text-navy-800">
                <FileCheck2 className="h-4 w-4 text-skybrand-600" />
                Live Tracking Timeline
              </div>
              <div className="mt-3 space-y-2.5 text-xs">
                {[
                  { label: 'Submitted', done: true },
                  { label: 'AI OCR Pre-Check', done: true },
                  { label: 'Processing', active: true },
                ].map((step) => (
                  <div key={step.label} className="flex items-center gap-2">
                    <span
                      className={`h-2.5 w-2.5 rounded-full ${
                        step.done
                          ? 'bg-emerald-500'
                          : step.active
                            ? 'bg-skybrand-600 ring-4 ring-skybrand-100'
                            : 'bg-slate-300'
                      }`}
                    />
                    <span className="font-medium text-navy-900">{step.label}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="mt-4 text-[11px] text-slate-500">
              Official portal links &amp; transparent fee breakdown included.
            </p>
          </div>
        </div>

        {/* Bottom trust strip */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-xs text-slate-600">
          <span>15+ Countries Supported</span>
          <span className="text-slate-300">•</span>
          <span>Encrypted Passport Storage</span>
          <span className="text-slate-300">•</span>
          <span>24/7 AI Visa Guide</span>
        </div>
      </div>
    </div>
  );
}
