import { useState, useEffect } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ExternalLink,
  Clock,
  DollarSign,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  FileText,
  Scale,
  Sparkles,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CountryFlag from '../components/CountryFlag';
import LoadingSpinner from '../components/LoadingSpinner';

export default function VisaDetailsPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const [country, setCountry] = useState(null);
  const [visaTypes, setVisaTypes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(
    searchParams.get('category') || 'Tourist'
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useDocumentTitle(country ? `${country.name} Visa Details` : 'Visa Details');

  useEffect(() => {
    setLoading(true);
    setError('');
    api
      .get(`/countries/${slug}`)
      .then((res) => {
        setCountry(res.data.country);
        const list = res.data.visaTypes || [];
        setVisaTypes(list);
        const requested = searchParams.get('category');
        if (requested && list.some((v) => v.category === requested)) {
          setSelectedCategory(requested);
        } else if (list.length > 0 && !list.some((v) => v.category === selectedCategory)) {
          setSelectedCategory(list[0].category);
        }
      })
      .catch((err) => setError(getApiErrorMessage(err, 'Could not load visa details.')))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <LoadingSpinner fullScreen label="Loading visa details..." />;

  if (error || !country) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-navy-900">Country Not Found</h1>
        <p className="mt-2 text-sm text-slate-600">{error}</p>
        <Link to="/countries" className="btn-primary mt-6">
          Back to Countries
        </Link>
      </div>
    );
  }

  const activeVisa = visaTypes.find((v) => v.category === selectedCategory) || visaTypes[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header card */}
      <div className="card-surface p-6 sm:p-8 bg-gradient-to-br from-white to-skybrand-50/50">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <CountryFlag isoCode={country.isoCode} name={country.name} className="h-12 w-20 shrink-0" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-skybrand-100 px-3 py-0.5 text-xs font-bold text-skybrand-800">
                  {country.region}
                </span>
                <span className="text-xs text-slate-500">
                  Capital: {country.capital} • Currency: {country.currency}
                </span>
              </div>
              <h1 className="mt-2 text-3xl font-extrabold text-navy-900">
                {country.name} Visa Guide
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-relaxed text-slate-600">
                {country.description}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5 shrink-0">
            <a
              href={country.officialPortalUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary text-xs"
            >
              Official Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <Link to={`/compare?slugs=${country.slug}`} className="btn-secondary text-xs">
              <Scale className="h-3.5 w-3.5" /> Compare
            </Link>
            <Link
              to={`/apply?country=${country.slug}&category=${activeVisa?.category || 'Tourist'}`}
              className="btn-primary text-xs"
            >
              Apply Now <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {country.highlights?.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {country.highlights.map((h) => (
              <span
                key={h}
                className="inline-flex items-center gap-1.5 rounded-xl border border-skybrand-200 bg-white px-3 py-1.5 text-xs font-medium text-navy-900"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-skybrand-600" />
                {h}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Category tabs */}
      <div className="mt-8 flex flex-wrap gap-2">
        {visaTypes.map((vt) => (
          <button
            key={vt._id}
            type="button"
            onClick={() => setSelectedCategory(vt.category)}
            className={`rounded-xl px-5 py-2.5 text-sm font-bold transition ${
              vt.category === activeVisa?.category
                ? 'bg-navy-900 text-white shadow-sm'
                : 'border border-slate-200 bg-white text-slate-700 hover:bg-skybrand-50'
            }`}
          >
            {vt.category} Visa
          </button>
        ))}
      </div>

      {/* Active Visa Details */}
      {activeVisa && (
        <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-3">
          <div className="lg:col-span-2 space-y-6">
            <div className="card-surface p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-xl font-extrabold text-navy-900">{activeVisa.title}</h2>
                {activeVisa.visaCode && (
                  <span className="rounded-lg bg-skybrand-50 px-3 py-1 text-xs font-bold text-skybrand-700">
                    Code: {activeVisa.visaCode}
                  </span>
                )}
              </div>
              <p className="mt-2 text-sm text-slate-600">{activeVisa.description}</p>

              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-400">Validity</span>
                  <p className="mt-1 text-xs font-bold text-navy-900">{activeVisa.validityPeriod}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-400">Max Stay</span>
                  <p className="mt-1 text-xs font-bold text-navy-900">{activeVisa.maxStayDuration}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-400">Entry Type</span>
                  <p className="mt-1 text-xs font-bold text-navy-900">{activeVisa.entryType}</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <span className="text-[11px] font-semibold text-slate-400">Interview</span>
                  <p className="mt-1 text-xs font-bold text-navy-900">
                    {activeVisa.interviewRequired ? 'Typically Required' : 'Usually Not Required'}
                  </p>
                </div>
              </div>
            </div>

            {/* Document Requirements */}
            <div className="card-surface p-6">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-skybrand-600" />
                <h3 className="text-lg font-bold text-navy-900">
                  Required &amp; Recommended Documents
                </h3>
              </div>

              <div className="mt-4 space-y-3">
                {(activeVisa.requirements || []).map((req) => (
                  <div
                    key={req._id}
                    className="rounded-2xl border border-slate-200/80 bg-slate-50/50 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-sm font-bold text-navy-900">{req.title}</h4>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          req.isMandatory
                            ? 'bg-navy-900 text-white'
                            : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {req.isMandatory ? 'Mandatory' : 'Supporting / Optional'}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                      {req.description}
                    </p>
                    {req.tips && (
                      <p className="mt-2 text-[11px] font-medium text-skybrand-700">
                        Tip: {req.tips}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right Sidebar: Estimates + Quick Actions */}
          <div className="space-y-5">
            <div className="card-surface p-6">
              <h3 className="text-base font-bold text-navy-900">Fee &amp; Timeline Estimates</h3>

              <div className="mt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="flex items-center gap-2 text-slate-600">
                    <DollarSign className="h-4 w-4 text-skybrand-600" />
                    Est. Government Fee
                  </span>
                  <span className="font-bold text-navy-900">
                    ${activeVisa.estimatedGovernmentFeeUsd} USD
                  </span>
                </div>
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <span className="text-slate-600">Platform Service Fee</span>
                  <span className="font-bold text-navy-900">
                    ${activeVisa.estimatedServiceFeeUsd} USD
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-slate-600">
                    <Clock className="h-4 w-4 text-skybrand-600" />
                    Est. Processing Time
                  </span>
                  <span className="font-bold text-navy-900">
                    {activeVisa.estimatedProcessingDaysMin}-{activeVisa.estimatedProcessingDaysMax}{' '}
                    business days
                  </span>
                </div>
              </div>

              <div className="mt-6 space-y-2.5">
                <Link
                  to={`/apply?country=${country.slug}&category=${activeVisa.category}`}
                  className="btn-primary w-full"
                >
                  Start {activeVisa.category} Application
                </Link>
                <Link
                  to={`/eligibility?country=${country.slug}&category=${activeVisa.category}`}
                  className="btn-sky w-full"
                >
                  <Sparkles className="h-4 w-4" /> Check Readiness Score
                </Link>
              </div>
            </div>

            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                <strong>Estimate Notice:</strong> {country.disclaimer}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
