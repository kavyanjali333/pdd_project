import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, AlertTriangle, CheckCircle2, AlertCircle, Loader2, ArrowRight } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function EligibilityPage() {
  useDocumentTitle('Visa Eligibility Assessment');
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [countries, setCountries] = useState([]);
  const [form, setForm] = useState({
    nationality: user?.nationality || '',
    destinationSlug: searchParams.get('country') || 'usa',
    visaCategory: searchParams.get('category') || 'Tourist',
    passportValidityMonths: 12,
    financialCoverage: 'moderate',
    employmentOrStudyStatus: 'employed',
    hasSponsorOrInvitation: false,
    hasConfirmedAdmissionOrOffer: false,
    priorTravelHistory: 'some',
    priorVisaRefusal: false,
    hasHealthInsurance: true,
    plannedStayDays: 14,
  });

  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api
      .get('/countries')
      .then((res) => setCountries(res.data.countries || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (user?.nationality && !form.nationality) {
      setForm((prev) => ({ ...prev, nationality: user.nationality }));
    }
  }, [user]);

  const handleAssess = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/eligibility/assess', form);
      setResult(data.assessment);
      showToast('Eligibility readiness assessment completed.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="max-w-3xl">
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          Transparent Readiness Analyzer
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          AI Visa Eligibility &amp; Readiness Assessment
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Evaluate your profile completeness against common visa prerequisites. We highlight missing
          details and potential concerns transparently.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleAssess} className="lg:col-span-7 card-surface p-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">Your Nationality</label>
              <input
                type="text"
                required
                value={form.nationality}
                onChange={(e) => setForm({ ...form, nationality: e.target.value })}
                placeholder="e.g., India, Brazil, Nigeria"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Destination Country
              </label>
              <select
                value={form.destinationSlug}
                onChange={(e) => setForm({ ...form, destinationSlug: e.target.value })}
                className="input-field"
              >
                {countries.map((c) => (
                  <option key={c._id} value={c.slug}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">Visa Category</label>
              <select
                value={form.visaCategory}
                onChange={(e) => setForm({ ...form, visaCategory: e.target.value })}
                className="input-field"
              >
                <option value="Tourist">Tourist</option>
                <option value="Student">Student</option>
                <option value="Business">Business</option>
                <option value="Work">Work</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Passport Validity Remaining (Months)
              </label>
              <input
                type="number"
                min={0}
                max={120}
                value={form.passportValidityMonths}
                onChange={(e) =>
                  setForm({ ...form, passportValidityMonths: Number(e.target.value) })
                }
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Financial Coverage
              </label>
              <select
                value={form.financialCoverage}
                onChange={(e) => setForm({ ...form, financialCoverage: e.target.value })}
                className="input-field"
              >
                <option value="strong">Strong liquid savings / full sponsorship</option>
                <option value="moderate">Moderate savings (3-6 mo statements)</option>
                <option value="limited">Limited / undocumented funds</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Current Occupation / Status
              </label>
              <select
                value={form.employmentOrStudyStatus}
                onChange={(e) => setForm({ ...form, employmentOrStudyStatus: e.target.value })}
                className="input-field"
              >
                <option value="employed">Full-time Employed</option>
                <option value="business_owner">Business Owner / Self-Employed</option>
                <option value="student">Enrolled Student</option>
                <option value="unemployed">Currently Unemployed / Between Roles</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Prior International Travel History
              </label>
              <select
                value={form.priorTravelHistory}
                onChange={(e) => setForm({ ...form, priorTravelHistory: e.target.value })}
                className="input-field"
              >
                <option value="extensive">Multiple prior visas &amp; trips</option>
                <option value="some">1-2 international trips</option>
                <option value="none">First-time international traveler</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Planned Stay Duration (Days)
              </label>
              <input
                type="number"
                min={1}
                max={1825}
                value={form.plannedStayDays}
                onChange={(e) => setForm({ ...form, plannedStayDays: Number(e.target.value) })}
                className="input-field"
              />
            </div>
          </div>

          <div className="space-y-2.5 rounded-2xl bg-slate-50 p-4 text-xs">
            <label className="flex items-center gap-2.5 font-medium text-navy-900">
              <input
                type="checkbox"
                checked={form.hasConfirmedAdmissionOrOffer}
                onChange={(e) =>
                  setForm({ ...form, hasConfirmedAdmissionOrOffer: e.target.checked })
                }
                className="h-4 w-4 rounded border-slate-300 text-skybrand-600"
              />
              I have an official University Admission Letter or Signed Job Offer (Student/Work)
            </label>
            <label className="flex items-center gap-2.5 font-medium text-navy-900">
              <input
                type="checkbox"
                checked={form.hasSponsorOrInvitation}
                onChange={(e) => setForm({ ...form, hasSponsorOrInvitation: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-skybrand-600"
              />
              I have a formal Host Invitation Letter or Employer Sponsorship
            </label>
            <label className="flex items-center gap-2.5 font-medium text-navy-900">
              <input
                type="checkbox"
                checked={form.hasHealthInsurance}
                onChange={(e) => setForm({ ...form, hasHealthInsurance: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-skybrand-600"
              />
              I have or will purchase valid travel/health insurance
            </label>
            <label className="flex items-center gap-2.5 font-medium text-navy-900">
              <input
                type="checkbox"
                checked={form.priorVisaRefusal}
                onChange={(e) => setForm({ ...form, priorVisaRefusal: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-skybrand-600"
              />
              I have had a prior visa refusal in the past
            </label>
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            {submitting ? 'Analyzing Readiness...' : 'Calculate Readiness Score'}
          </button>
        </form>

        {/* Results Panel */}
        <div className="lg:col-span-5 space-y-5">
          {!result ? (
            <div className="card-surface p-8 text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-skybrand-50 text-skybrand-600">
                <Sparkles className="h-7 w-7" />
              </div>
              <h2 className="mt-4 text-lg font-bold text-navy-900">Your Readiness Report</h2>
              <p className="mt-2 text-sm text-slate-500">
                Complete the questionnaire on the left to inspect your transparent readiness score,
                factor breakdown, and recommended next steps.
              </p>
            </div>
          ) : (
            <div className="card-surface p-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
                    {result.destination} • {result.visaCategory}
                  </span>
                  <h2 className="text-xl font-extrabold text-navy-900">{result.readinessLevel}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Based on profile completeness &amp; prerequisites
                  </p>
                </div>
                <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                  <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke="#E2E8F0"
                      strokeWidth="7"
                    />
                    <circle
                      cx="40"
                      cy="40"
                      r="34"
                      fill="none"
                      stroke={
                        result.readinessScore >= 80
                          ? '#059669'
                          : result.readinessScore >= 55
                            ? '#0284C7'
                            : '#D97706'
                      }
                      strokeWidth="7"
                      strokeLinecap="round"
                      strokeDasharray={213.6}
                      strokeDashoffset={213.6 - (213.6 * result.readinessScore) / 100}
                    />
                  </svg>
                  <div className="absolute flex flex-col items-center">
                    <span className="text-lg font-extrabold text-navy-900 leading-none">
                      {result.readinessScore}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-400">/ 100</span>
                  </div>
                </div>
              </div>

              {/* Factor breakdown */}
              <div className="space-y-2.5">
                {result.breakdown.map((b) => (
                  <div key={b.factor} className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs font-bold text-navy-900">
                      <span>{b.factor}</span>
                      <span>
                        {b.score} / {b.max}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                      <div
                        className="h-full rounded-full bg-skybrand-600"
                        style={{ width: `${(b.score / b.max) * 100}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-slate-500">{b.note}</p>
                  </div>
                ))}
              </div>

              {result.missingInformation.length > 0 && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertCircle className="h-4 w-4 text-rose-600" /> Missing Information
                  </p>
                  <ul className="mt-1.5 list-disc pl-5 space-y-1">
                    {result.missingInformation.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.potentialConcerns.length > 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <AlertTriangle className="h-4 w-4 text-amber-600" /> Potential Concerns
                  </p>
                  <ul className="mt-1.5 list-disc pl-5 space-y-1">
                    {result.potentialConcerns.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                </div>
              )}

              {result.recommendations.length > 0 && (
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs text-emerald-900">
                  <p className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Recommended Next Steps
                  </p>
                  <ul className="mt-1.5 list-disc pl-5 space-y-1">
                    {result.recommendations.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Explicit non-guarantee disclaimer */}
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-[11px] text-slate-600">
                <strong>Important Disclaimer:</strong> {result.disclaimer}
              </div>

              <Link
                to={`/apply?country=${form.destinationSlug}&category=${form.visaCategory}`}
                className="btn-primary w-full"
              >
                Proceed to Application <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
