import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Search, Filter, ArrowRight, Globe2, Scale, Info } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import CountryFlag from '../components/CountryFlag';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

const REGIONS = ['All', 'North America', 'Europe', 'Asia', 'Middle East', 'Oceania'];
const CATEGORIES = ['All', 'Tourist', 'Student', 'Business', 'Work'];

export default function CountriesPage() {
  useDocumentTitle('Countries');
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [region, setRegion] = useState(searchParams.get('region') || 'All');
  const [category, setCategory] = useState(searchParams.get('category') || 'All');
  const [sort, setSort] = useState('popular');
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedForCompare, setSelectedForCompare] = useState([]);

  useEffect(() => {
    const qSearch = searchParams.get('search') || '';
    const qRegion = searchParams.get('region') || 'All';
    const qCat = searchParams.get('category') || 'All';
    setSearch(qSearch);
    setRegion(qRegion);
    setCategory(qCat);
  }, [searchParams]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (region !== 'All') params.set('region', region);
    if (category !== 'All') params.set('category', category);
    params.set('sort', sort);

    api
      .get(`/countries?${params.toString()}`)
      .then((res) => {
        if (active) setCountries(res.data.countries || []);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Failed to load destinations.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, region, category, sort]);

  const toggleCompare = (slug) => {
    setSelectedForCompare((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 4 ? [...prev, slug] : prev
    );
  };

  const resetFilters = () => {
    setSearch('');
    setRegion('All');
    setCategory('All');
    setSort('popular');
    setSearchParams({});
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
            Destination Directory
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
            Explore Supported Visa Destinations
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Search, filter, and compare visa categories, estimated fees, and processing times.
          </p>
        </div>

        {selectedForCompare.length > 0 && (
          <Link
            to={`/compare?slugs=${selectedForCompare.join(',')}`}
            className="btn-sky"
          >
            <Scale className="h-4 w-4" />
            Compare Selected ({selectedForCompare.length})
          </Link>
        )}
      </div>

      {/* Filters */}
      <div className="mt-7 card-surface p-4 grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search country, city, or keyword..."
            className="input-field pl-10"
          />
        </div>
        <div className="md:col-span-3">
          <select value={region} onChange={(e) => setRegion(e.target.value)} className="input-field">
            {REGIONS.map((r) => (
              <option key={r} value={r}>
                Region: {r}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="input-field"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                Visa: {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input-field">
            <option value="popular">Sort: Popular</option>
            <option value="name">Sort: A-Z</option>
            <option value="fee_asc">Fee: Low to High</option>
            <option value="fee_desc">Fee: High to Low</option>
          </select>
        </div>
        {(search || region !== 'All' || category !== 'All' || sort !== 'popular') && (
          <div className="md:col-span-12 flex justify-end">
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-bold text-skybrand-700 hover:underline"
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Disclaimer */}
      <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-skybrand-200 bg-skybrand-50/70 px-4 py-3 text-xs text-navy-800">
        <Info className="h-4 w-4 text-skybrand-600 shrink-0 mt-0.5" />
        <span>
          Fees, processing timelines, and checklists shown below are estimates only. Always verify
          against official government immigration websites linked inside each country page.
        </span>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Searching countries..." />
      ) : countries.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={Globe2}
            title="No matching destinations found"
            description="Try adjusting your search keyword, region, or visa category filter."
            action={
              <button type="button" onClick={resetFilters} className="btn-secondary">
                <Filter className="h-4 w-4" /> Reset Filters
              </button>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {countries.map((c) => {
            const isSelected = selectedForCompare.includes(c.slug);
            return (
              <div key={c._id} className="card-surface flex flex-col justify-between p-6">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <CountryFlag isoCode={c.isoCode} name={c.name} className="h-9 w-14" />
                      <div>
                        <h2 className="text-lg font-bold text-navy-900">{c.name}</h2>
                        <p className="text-xs text-slate-500">
                          {c.region} • {c.capital}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleCompare(c.slug)}
                      className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                        isSelected
                          ? 'border-skybrand-500 bg-skybrand-600 text-white'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-skybrand-300'
                      }`}
                    >
                      {isSelected ? 'Compared' : '+ Compare'}
                    </button>
                  </div>

                  <p className="mt-3 text-sm leading-relaxed text-slate-600 line-clamp-3">
                    {c.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {(c.visaTypes || []).map((vt) => (
                      <span
                        key={vt._id}
                        className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-navy-800"
                      >
                        {vt.category}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 border-t border-slate-100 pt-4 flex items-center justify-between">
                  <div className="text-xs">
                    <span className="block text-slate-400">Est. Processing</span>
                    <span className="font-semibold text-navy-900">
                      {c.estimatedProcessingSummary}
                    </span>
                  </div>
                  <Link to={`/countries/${c.slug}`} className="btn-primary py-2 px-4 text-xs">
                    View Details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
