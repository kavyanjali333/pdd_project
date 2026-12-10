import { Link } from 'react-router-dom';
import { PlaneTakeoff, ShieldAlert, Mail, Globe } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-navy-950 text-slate-300 no-print">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2.5 text-white">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-skybrand-600">
                <PlaneTakeoff className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-extrabold">Hassle-Free Visa</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              AI-assisted visa guidance, OCR document pre-verification, country comparison, and
              real-time application tracking in one transparent workspace.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Explore</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/countries" className="hover:text-skybrand-400">Destination Countries</Link></li>
              <li><Link to="/visa-categories" className="hover:text-skybrand-400">Visa Categories</Link></li>
              <li><Link to="/compare" className="hover:text-skybrand-400">Compare Countries</Link></li>
              <li><Link to="/eligibility" className="hover:text-skybrand-400">Eligibility Assessment</Link></li>
              <li><Link to="/assistant" className="hover:text-skybrand-400">AI Visa Guide</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Company</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/about" className="hover:text-skybrand-400">About Us</Link></li>
              <li><Link to="/how-it-works" className="hover:text-skybrand-400">How It Works</Link></li>
              <li><Link to="/faqs" className="hover:text-skybrand-400">FAQs</Link></li>
              <li><Link to="/contact" className="hover:text-skybrand-400">Contact Us</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">Support &amp; Trust</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-400">
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-skybrand-400" />
                support@hasslefreevisa.local
              </li>
              <li className="flex items-center gap-2">
                <Globe className="h-4 w-4 text-skybrand-400" />
                15+ Global Destinations
              </li>
            </ul>
          </div>
        </div>

        {/* Official Disclaimer Banner */}
        <div className="mt-10 rounded-2xl border border-navy-800 bg-navy-900/90 p-4 flex items-start gap-3 text-xs text-slate-300">
          <ShieldAlert className="h-5 w-5 text-skybrand-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>Official Notice:</strong> Hassle-Free Visa Assistance is an independent visa
            preparation and tracking platform. Fees, processing times, and checklists displayed are
            informational estimates only. Always verify current requirements with official government
            immigration portals. Automated OCR and eligibility checks do not verify document
            authenticity or guarantee embassy approval.
          </p>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-navy-800 pt-6 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} Hassle-Free Visa Assistance. All rights reserved.</p>
          <p>White • Light Blue • Navy Security-First Design</p>
        </div>
      </div>
    </footer>
  );
}
