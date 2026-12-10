import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Plane, GraduationCap, Building2, Briefcase, ArrowRight } from 'lucide-react';
import api from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CountryFlag from '../components/CountryFlag';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORY_CARDS = [
  {
    key: 'Tourist',
    icon: Plane,
    tagline: 'Leisure, family visits & sightseeing',
    typicalDocs: ['Valid Passport (6+ months)', 'Biometric Photo', '3-6 Month Bank Statement', 'Flight & Hotel Itinerary'],
  },
  {
    key: 'Student',
    icon: GraduationCap,
    tagline: 'University degrees, exchanges & language programs',
    typicalDocs: ['Valid Passport', 'Official University Offer (I-20 / CAS / LOA / CoE)', 'Tuition & Living Funds Proof', 'Health Insurance'],
  },
  {
    key: 'Business',
    icon: Building2,
    tagline: 'Conferences, client meetings & trade missions',
    typicalDocs: ['Valid Passport', 'Signed Host Invitation Letter', 'Employer Dispatch Letter', 'Bank / Company Financials'],
  },
  {
    key: 'Work',
    icon: Briefcase,
    tagline: 'Sponsored roles, skilled permits & intra-company transfers',
    typicalDocs: ['Valid Passport', 'Signed Job Offer & Sponsorship Approval', 'Academic & Experience Credentials', 'Police / Medical Checks (where applicable)'],
  },
];

export default function VisaCategoriesPage() {
  useDocumentTitle('Visa Categories');
  const [selected, setSelected] = useState('Tourist');
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api
      .get(`/countries?category=${selected}`)
      .then((res) => setCountries(res.data.countries || []))
      .catch(() => setCountries([]))
      .finally(() => setLoading(false));
  }, [selected]);

  const activeCard = CATEGORY_CARDS.find((c) => c.key === selected) || CATEGORY_CARDS[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          Visa Categories
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          Choose the Right Visa Pathway
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Select a visa category below to review common document requirements and compare
          available destinations.
        </p>
      </div>

      {/* Category Tabs */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {CATEGORY_CARDS.map((card) => {
          const isActive = selected === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => setSelected(card.key)}
              className={`rounded-2xl border p-5 text-left transition ${
                isActive
                  ? 'border-skybrand-500 bg-navy-900 text-white shadow-elevated'
                  : 'border-slate-200 bg-white text-navy-900 hover:border-skybrand-300'
              }`}
            >
              <card.icon
                className={`h-6 w-6 ${isActive ? 'text-skybrand-400' : 'text-skybrand-600'}`}
              />
              <h2 className="mt-3 text-lg font-bold">{card.key} Visa</h2>
              <p className={`mt-1 text-xs ${isActive ? 'text-slate-300' : 'text-slate-500'}`}>
                {card.tagline}
              </p>
            </button>
          );
        })}
      </div>

      {/* Category Checklist Summary */}
      <div className="mt-8 card-surface p-6 bg-skybrand-50/50">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-bold text-navy-900">
              Common Requirements for {activeCard.key} Visas
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Exact rules depend on destination country and applicant nationality.
            </p>
          </div>
          <Link to={`/apply?category=${activeCard.key}`} className="btn-primary text-xs">
            Start {activeCard.key} Application <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {activeCard.typicalDocs.map((doc) => (
            <div
              key={doc}
              className="rounded-xl border border-skybrand-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-navy-900"
            >
              {doc}
            </div>
          ))}
        </div>
      </div>

      {/* Matching Destinations */}
      <div className="mt-10">
        <h3 className="text-xl font-bold text-navy-900">
          Destinations Offering {selected} Visas ({countries.length})
        </h3>
        {loading ? (
          <LoadingSpinner label={`Loading ${selected} visa destinations...`} />
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {countries.map((c) => {
              const vt = c.visaTypes?.find((v) => v.category === selected);
              return (
                <div key={c._id} className="card-surface p-5 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center gap-3">
                      <CountryFlag isoCode={c.isoCode} name={c.name} className="h-8 w-12" />
                      <div>
                        <h4 className="font-bold text-navy-900">{c.name}</h4>
                        <p className="text-xs text-skybrand-700 font-semibold">
                          {vt?.title || `${selected} Visa`}
                        </p>
                      </div>
                    </div>
                    {vt && (
                      <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-slate-50 p-3 text-xs">
                        <div>
                          <span className="text-slate-400 block">Est. Govt Fee</span>
                          <span className="font-bold text-navy-900">
                            ${vt.estimatedGovernmentFeeUsd} USD
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-400 block">Est. Processing</span>
                          <span className="font-bold text-navy-900">
                            {vt.estimatedProcessingDaysMin}-{vt.estimatedProcessingDaysMax} days
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2">
                    <Link
                      to={`/countries/${c.slug}?category=${selected}`}
                      className="btn-secondary py-2 px-3.5 text-xs flex-1"
                    >
                      Requirements
                    </Link>
                    <Link
                      to={`/apply?country=${c.slug}&category=${selected}`}
                      className="btn-primary py-2 px-3.5 text-xs flex-1"
                    >
                      Apply Now
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
