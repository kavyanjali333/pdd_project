import { useState } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

const FAQ_ITEMS = [
  {
    category: 'General',
    q: 'Are visa fees and processing timelines on this site official?',
    a: 'No. All fees, processing days, and requirements displayed are structured estimates for planning purposes. Always verify final requirements on the official government or embassy portal linked on each country page.',
  },
  {
    category: 'General',
    q: 'Does a high Visa Readiness Score guarantee visa approval?',
    a: 'No. The Readiness Score evaluates profile completeness and alignment with common prerequisites (such as 6+ months passport validity and supporting documents). It is NOT an approval prediction and cannot guarantee embassy approval.',
  },
  {
    category: 'AI & OCR',
    q: 'What does AI Document Verification actually check?',
    a: 'It uses Python OpenCV and Tesseract OCR to check image resolution, sharpness, brightness, face visibility on photographs, passport expiry dates, and presence of key fields on bank statements or invitation letters. It does NOT verify legal authenticity.',
  },
  {
    category: 'AI & OCR',
    q: 'What happens if the Python OCR service or Gemini/OpenAI key is not configured?',
    a: 'The platform automatically runs in a clearly labelled Demo Mode with local fallback validation and structured knowledge-base guidance, rather than pretending an external API is active.',
  },
  {
    category: 'Payments',
    q: 'How are government fees and service fees handled?',
    a: 'Estimated government fees and platform service fees are displayed as separate line items. Checkout runs in Razorpay test mode (or Demo Test Mode when keys are absent), and raw card numbers are never collected or stored.',
  },
  {
    category: 'Security',
    q: 'How is my passport number and uploaded paperwork protected?',
    a: 'Passport numbers are encrypted at rest using AES-256-GCM, masked in UI tables, and uploaded documents are stored privately and served only via authenticated owner or administrator endpoints.',
  },
];

export default function FaqsPage() {
  useDocumentTitle('FAQs');
  const [query, setQuery] = useState('');
  const [openIdx, setOpenIdx] = useState(0);

  const filtered = FAQ_ITEMS.filter(
    (item) =>
      item.q.toLowerCase().includes(query.toLowerCase()) ||
      item.a.toLowerCase().includes(query.toLowerCase()) ||
      item.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          Help Center
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">Frequently Asked Questions</h1>
        <p className="mt-2 text-sm text-slate-600">
          Everything you need to know about AI document checks, readiness scores, tracking, and
          payments.
        </p>
      </div>

      <div className="relative mt-8">
        <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter FAQs (e.g., OCR, passport, Razorpay, approval)..."
          className="input-field pl-10"
        />
      </div>

      <div className="mt-6 space-y-3">
        {filtered.map((item, idx) => (
          <div key={item.q} className="card-surface overflow-hidden">
            <button
              type="button"
              onClick={() => setOpenIdx(openIdx === idx ? -1 : idx)}
              className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
            >
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-skybrand-600">
                  {item.category}
                </span>
                <p className="text-sm font-bold text-navy-900">{item.q}</p>
              </div>
              <ChevronDown
                className={`h-4 w-4 shrink-0 text-slate-500 transition ${
                  openIdx === idx ? 'rotate-180' : ''
                }`}
              />
            </button>
            {openIdx === idx && (
              <div className="border-t border-slate-100 px-5 py-4 text-sm leading-relaxed text-slate-600">
                {item.a}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
