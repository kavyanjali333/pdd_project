import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Scale, Info, ArrowRight } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CountryFlag from '../components/CountryFlag';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORIES = ['Tourist', 'Student', 'Business', 'Work'];

export default function ComparePage() {
  useDocumentTitle('Compare Countries');
  const [searchParams] = useSearchParams();
  const [allCountries, setAllCountries] = useState([]);
  const [selectedSlugs, setSelectedSlugs] = useState(() => {
    const param = searchParams.get('slugs');
    return param
      ? param.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 4)
      : ['usa', 'uk', 'canada'];
  });
  const [category, setCategory] = useState('Tourist');
  const [compared, setCompared] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/countries')
      .then((res) => setAllCountries(res.data.countries || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedSlugs.length === 0) {
      setCompared([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    api
      .get(`/countries/compare?slugs=${selectedSlugs.join(',')}&category=${category}`)
      .then((res) => setCompared(res.data.compared || []))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [selectedSlugs, category]);

  const toggleSlug = (slug) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length < 4
          ? [...prev, slug]
          : [...prev.slice(1), slug]
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
            Side-by-Side Comparison
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
            Compare Visa Destinations
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Select up to 4 countries and a visa category to compare estimated fees, processing
            times, and document counts.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                category === cat
                  ? 'bg-navy-900 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-skybrand-50'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Country selector pills */}
      <div className="mt-6 card-surface p-4">
        <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
          Select Countries (up to 4):
        </p>
        <div className="flex flex-wrap gap-2">
          {allCountries.map((c) => {
            const active = selectedSlugs.includes(c.slug);
            return (
              <button
                key={c._id}
                type="button"
                onClick={() => toggleSlug(c.slug)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                  active
                    ? 'border-skybrand-500 bg-skybrand-50 text-skybrand-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                }`}
              >
                <CountryFlag isoCode={c.isoCode} name={c.name} className="h-4 w-6" />
                {c.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex items-start gap-2 rounded-xl border border-skybrand-200 bg-skybrand-50/70 px-4 py-3 text-xs text-navy-800">
        <Info className="h-4 w-4 text-skybrand-600 shrink-0 mt-0.5" />
        <span>
          All fees and processing durations shown below are estimates for comparison only. Always
          confirm official figures with each country’s immigration portal.
        </span>
      </div>

      {error && (
        <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Building comparison table..." />
      ) : compared.length === 0 ? (
        <div className="mt-8 card-surface p-10 text-center">
          <Scale className="mx-auto h-8 w-8 text-skybrand-600" />
          <p className="mt-3 text-sm font-bold text-navy-900">
            Select at least one country above to compare.
          </p>
        </div>
      ) : (
        <div className="mt-6 card-surface overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-navy-900 text-white">
              <tr>
                <th className="px-5 py-4 text-left text-xs font-bold uppercase tracking-wider">
                  Attribute ({category})
                </th>
                {compared.map((c) => (
                  <th key={c._id} className="px-5 py-4 text-left">
                    <div className="flex items-center gap-2.5">
                      <CountryFlag isoCode={c.isoCode} name={c.name} className="h-6 w-9" />
                      <div>
                        <span className="block font-bold">{c.name}</span>
                        <span className="text-[11px] font-normal text-skybrand-200">{c.region}</span>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white text-xs">
              {[
                {
                  label: 'Visa Title / Code',
                  render: (c, v) => (v ? `${v.title} (${v.visaCode || v.category})` : 'N/A'),
                },
                {
                  label: 'Est. Government Fee',
                  render: (_c, v) => (v ? `$${v.estimatedGovernmentFeeUsd} USD` : 'N/A'),
                },
                {
                  label: 'Platform Service Fee',
                  render: (_c, v) => (v ? `$${v.estimatedServiceFeeUsd} USD` : 'N/A'),
                },
                {
                  label: 'Est. Processing Time',
                  render: (_c, v) =>
                    v ? `${v.estimatedProcessingDaysMin}-${v.estimatedProcessingDaysMax} business days` : 'N/A',
                },
                {
                  label: 'Typical Validity',
                  render: (_c, v) => v?.validityPeriod || 'N/A',
                },
                {
                  label: 'Max Stay',
                  render: (_c, v) => v?.maxStayDuration || 'N/A',
                },
                {
                  label: 'Interview Required',
                  render: (_c, v) => (v ? (v.interviewRequired ? 'Usually Yes' : 'Usually No') : 'N/A'),
                },
                {
                  label: 'Document Checklist',
                  render: (_c, v) =>
                    v?.requirements?.length ? (
                      <ul className="list-disc pl-4 space-y-1">
                        {v.requirements.map((r) => (
                          <li key={r._id}>{r.title}</li>
                        ))}
                      </ul>
                    ) : (
                      'Standard checklist'
                    ),
                },
              ].map((row) => (
                <tr key={row.label} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-bold text-navy-900 whitespace-nowrap align-top">
                    {row.label}
                  </td>
                  {compared.map((c) => {
                    const visa = c.visaTypes?.find((vt) => vt.category === category);
                    return (
                      <td key={c._id} className="px-5 py-3.5 text-slate-700 align-top">
                        {row.render(c, visa)}
                      </td>
                    );
                  })}
                </tr>
              ))}
              <tr className="bg-slate-50">
                <td className="px-5 py-4 font-bold text-navy-900">Action</td>
                {compared.map((c) => (
                  <td key={c._id} className="px-5 py-4">
                    <Link
                      to={`/apply?country=${c.slug}&category=${category}`}
                      className="btn-primary py-2 px-3.5 text-xs"
                    >
                      Apply <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
