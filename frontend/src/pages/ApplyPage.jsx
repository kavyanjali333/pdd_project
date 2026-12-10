import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { Save, Send, Loader2, ArrowLeft, ArrowRight, CheckCircle2, AlertTriangle } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import LoadingSpinner from '../components/LoadingSpinner';

const CATEGORIES = ['Tourist', 'Student', 'Business', 'Work'];

export default function ApplyPage() {
  useDocumentTitle('Visa Application Form');
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);
  const [validationErrors, setValidationErrors] = useState([]);

  const [form, setForm] = useState({
    countrySlug: searchParams.get('country') || 'usa',
    visaCategory: searchParams.get('category') || 'Tourist',
    personalInfo: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
      dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '1995-01-15',
      nationality: user?.nationality || '',
      gender: 'Prefer not to say',
      maritalStatus: 'Single',
      residentialAddress: user?.address || '',
      occupation: '',
    },
    passportDetails: {
      passportNumber: '',
      issuingCountry: user?.nationality || '',
      issueDate: '2022-01-10',
      expiryDate: '2032-01-09',
    },
    travelDetails: {
      intendedArrivalDate: '2027-03-15',
      intendedDepartureDate: '2027-03-28',
      travelPurpose: '',
      accommodationAddress: '',
      hasPriorVisas: false,
      priorRefusalHistory: false,
      priorRefusalNotes: '',
    },
    additionalNotes: '',
  });

  useEffect(() => {
    const loadData = async () => {
      try {
        const cRes = await api.get('/countries');
        setCountries(cRes.data.countries || []);

        if (id) {
          const appRes = await api.get(`/applications/${id}`);
          const app = appRes.data.application;
          setForm({
            countrySlug: app.country?.slug || 'usa',
            visaCategory: app.visaCategory || 'Tourist',
            personalInfo: {
              ...app.personalInfo,
              dateOfBirth: app.personalInfo?.dateOfBirth
                ? app.personalInfo.dateOfBirth.slice(0, 10)
                : '',
            },
            passportDetails: {
              passportNumber: app.passportDetails?.passportNumberMasked || '',
              issuingCountry: app.passportDetails?.issuingCountry || '',
              issueDate: app.passportDetails?.issueDate
                ? app.passportDetails.issueDate.slice(0, 10)
                : '',
              expiryDate: app.passportDetails?.expiryDate
                ? app.passportDetails.expiryDate.slice(0, 10)
                : '',
            },
            travelDetails: {
              ...app.travelDetails,
              intendedArrivalDate: app.travelDetails?.intendedArrivalDate
                ? app.travelDetails.intendedArrivalDate.slice(0, 10)
                : '',
              intendedDepartureDate: app.travelDetails?.intendedDepartureDate
                ? app.travelDetails.intendedDepartureDate.slice(0, 10)
                : '',
            },
            additionalNotes: app.additionalNotes || '',
          });
        }
      } catch (err) {
        showToast(getApiErrorMessage(err), 'error');
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [id]);

  useEffect(() => {
    if (!id && user) {
      setForm((prev) => ({
        ...prev,
        personalInfo: {
          ...prev.personalInfo,
          fullName: prev.personalInfo.fullName || user.fullName || '',
          email: prev.personalInfo.email || user.email || '',
          phone: prev.personalInfo.phone || user.phone || '',
          nationality: prev.personalInfo.nationality || user.nationality || '',
          residentialAddress: prev.personalInfo.residentialAddress || user.address || '',
        },
        passportDetails: {
          ...prev.passportDetails,
          issuingCountry: prev.passportDetails.issuingCountry || user.nationality || '',
        },
      }));
    }
  }, [id, user]);

  const selectedCountry = countries.find((c) => c.slug === form.countrySlug);
  const availableCategories =
    selectedCountry?.visaTypes?.length > 0
      ? selectedCountry.visaTypes.map((v) => v.category)
      : CATEGORIES;
  const selectedVisa = selectedCountry?.visaTypes?.find(
    (v) => v.category === form.visaCategory
  );

  const getPassportExpiryWarning = () => {
    if (!form.passportDetails.expiryDate || !form.travelDetails.intendedDepartureDate) return '';
    const exp = new Date(form.passportDetails.expiryDate);
    const dep = new Date(form.travelDetails.intendedDepartureDate);
    if (Number.isNaN(exp.getTime()) || Number.isNaN(dep.getTime())) return '';
    const diffDays = Math.round((exp - dep) / (1000 * 60 * 60 * 24));
    if (diffDays < 0) {
      return 'Your passport expires BEFORE your intended departure date. Renew it before applying.';
    }
    if (diffDays < 180) {
      return `Your passport has only ${diffDays} days remaining after departure. Most destinations require 180+ days (6 months).`;
    }
    return '';
  };

  const validateStep = (targetStep) => {
    const errs = [];
    if (targetStep === 1) {
      if (!form.countrySlug) errs.push('Select a destination country.');
      if (!selectedVisa) errs.push('Select an available visa category for this destination.');
    } else if (targetStep === 2) {
      if (!form.personalInfo.fullName?.trim()) errs.push('Full name is required.');
      if (!/^\S+@\S+\.\S+$/.test(form.personalInfo.email || '')) {
        errs.push('Valid email address is required.');
      }
      if (!form.personalInfo.phone?.trim()) errs.push('Phone number is required.');
      if (!form.personalInfo.dateOfBirth) errs.push('Date of birth is required.');
      if (!form.personalInfo.nationality?.trim()) errs.push('Nationality is required.');
      if (!form.personalInfo.residentialAddress?.trim()) {
        errs.push('Residential address is required.');
      }
    } else if (targetStep === 3) {
      if (!form.passportDetails.passportNumber?.trim()) errs.push('Passport number is required.');
      if (!form.passportDetails.issuingCountry?.trim()) {
        errs.push('Passport issuing country is required.');
      }
      if (!form.passportDetails.issueDate) errs.push('Passport issue date is required.');
      if (!form.passportDetails.expiryDate) errs.push('Passport expiry date is required.');
      if (
        form.passportDetails.issueDate &&
        form.passportDetails.expiryDate &&
        new Date(form.passportDetails.expiryDate) <= new Date(form.passportDetails.issueDate)
      ) {
        errs.push('Passport expiry date must be after the issue date.');
      }
    } else if (targetStep === 4) {
      if (!form.travelDetails.intendedArrivalDate) errs.push('Intended arrival date is required.');
      if (!form.travelDetails.intendedDepartureDate) {
        errs.push('Intended departure date is required.');
      }
      if (
        form.travelDetails.intendedArrivalDate &&
        form.travelDetails.intendedDepartureDate &&
        new Date(form.travelDetails.intendedDepartureDate) <
          new Date(form.travelDetails.intendedArrivalDate)
      ) {
        errs.push('Intended departure date must be on or after the arrival date.');
      }
      if (!form.travelDetails.travelPurpose?.trim()) errs.push('Travel purpose is required.');
    }
    return errs;
  };

  const handleNextStep = () => {
    const errs = validateStep(step);
    if (errs.length > 0) {
      setValidationErrors(errs);
      showToast(errs[0], 'error');
      return;
    }
    setValidationErrors([]);
    setStep(step + 1);
  };

  const handleSave = async (submitNow) => {
    for (const s of [1, 2, 3, 4]) {
      const errs = validateStep(s);
      if (errs.length > 0) {
        setValidationErrors(errs);
        setStep(s);
        showToast(errs[0], 'error');
        return;
      }
    }
    setValidationErrors([]);

    setSubmitting(true);
    try {
      if (id) {
        await api.put(`/applications/${id}`, form);
        if (submitNow) {
          await api.post(`/applications/${id}/submit`, {});
          showToast('Application updated and submitted!', 'success');
        } else {
          showToast('Draft updated successfully.', 'success');
        }
        navigate(`/applications/${id}`);
      } else {
        const { data } = await api.post('/applications', {
          ...form,
          submitNow,
        });
        showToast(data.message, 'success');
        navigate(`/applications/${data.application._id}`);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Preparing application form..." />;

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          {id ? 'Edit Draft Application' : 'New Visa Application'}
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
          Visa Application Wizard
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Complete the steps below. You can save as a Draft anytime or submit to generate your
          tracking reference.
        </p>
      </div>

      {/* Stepper */}
      <div className="mt-6 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        {[
          { num: 1, title: 'Destination & Visa' },
          { num: 2, title: 'Personal Info' },
          { num: 3, title: 'Passport Details' },
          { num: 4, title: 'Travel & Review' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            onClick={() => setStep(s.num)}
            className={`flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold transition ${
              step === s.num
                ? 'border-skybrand-500 bg-navy-900 text-white'
                : step > s.num
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600'
            }`}
          >
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 text-[11px]">
              {step > s.num ? <CheckCircle2 className="h-3.5 w-3.5" /> : s.num}
            </span>
            {s.title}
          </button>
        ))}
      </div>

      <div className="mt-6 card-surface p-6 sm:p-8 space-y-6">
        {validationErrors.length > 0 && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-900">
            <p className="font-bold">Please fix the following before continuing:</p>
            <ul className="mt-1 list-disc pl-4 space-y-0.5">
              {validationErrors.map((errMsg) => (
                <li key={errMsg}>{errMsg}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Step 1 */}
        {step === 1 && (
          <div className="space-y-5">
            <h2 className="text-lg font-bold text-navy-900">1. Select Country &amp; Visa Type</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">
                  Destination Country
                </label>
                <select
                  disabled={Boolean(id)}
                  value={form.countrySlug}
                  onChange={(e) => {
                    const nextSlug = e.target.value;
                    const nextCountry = countries.find((c) => c.slug === nextSlug);
                    const nextCats = nextCountry?.visaTypes?.map((v) => v.category) || CATEGORIES;
                    setForm({
                      ...form,
                      countrySlug: nextSlug,
                      visaCategory: nextCats.includes(form.visaCategory)
                        ? form.visaCategory
                        : nextCats[0] || 'Tourist',
                    });
                  }}
                  className="input-field disabled:bg-slate-100"
                >
                  {countries.map((c) => (
                    <option key={c._id} value={c.slug}>
                      {c.name} ({c.region})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">
                  Visa Category
                </label>
                <select
                  disabled={Boolean(id)}
                  value={form.visaCategory}
                  onChange={(e) => setForm({ ...form, visaCategory: e.target.value })}
                  className="input-field disabled:bg-slate-100"
                >
                  {availableCategories.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {selectedVisa && (
              <div className="rounded-2xl border border-skybrand-200 bg-skybrand-50/70 p-4 text-xs space-y-1.5">
                <p className="text-sm font-bold text-navy-900">{selectedVisa.title}</p>
                <p className="text-slate-600">
                  Est. Government Fee: <strong>${selectedVisa.estimatedGovernmentFeeUsd} USD</strong> •
                  Service Fee: <strong>${selectedVisa.estimatedServiceFeeUsd} USD</strong> •
                  Est. Processing:{' '}
                  <strong>
                    {selectedVisa.estimatedProcessingDaysMin}-{selectedVisa.estimatedProcessingDaysMax}{' '}
                    business days
                  </strong>
                </p>
              </div>
            )}
          </div>
        )}

        {/* Step 2 */}
        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-navy-900">2. Applicant Personal Information</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Full Name (as in Passport)</label>
                <input
                  type="text"
                  required
                  value={form.personalInfo.fullName}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      personalInfo: { ...form.personalInfo, fullName: e.target.value },
                    })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Email</label>
                <input
                  type="email"
                  required
                  value={form.personalInfo.email}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      personalInfo: { ...form.personalInfo, email: e.target.value },
                    })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Phone Number</label>
                <input
                  type="tel"
                  required
                  value={form.personalInfo.phone}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      personalInfo: { ...form.personalInfo, phone: e.target.value },
                    })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Date of Birth</label>
                <input
                  type="date"
                  required
                  value={form.personalInfo.dateOfBirth}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      personalInfo: { ...form.personalInfo, dateOfBirth: e.target.value },
                    })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Nationality</label>
                <input
                  type="text"
                  required
                  value={form.personalInfo.nationality}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      personalInfo: { ...form.personalInfo, nationality: e.target.value },
                    })
                  }
                  placeholder="e.g., India"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Occupation</label>
                <input
                  type="text"
                  value={form.personalInfo.occupation}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      personalInfo: { ...form.personalInfo, occupation: e.target.value },
                    })
                  }
                  placeholder="Software Engineer / Student"
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Residential Address
              </label>
              <input
                type="text"
                required
                value={form.personalInfo.residentialAddress}
                onChange={(e) =>
                  setForm({
                    ...form,
                    personalInfo: { ...form.personalInfo, residentialAddress: e.target.value },
                  })
                }
                placeholder="Street, City, Postal Code, Country"
                className="input-field"
              />
            </div>
          </div>
        )}

        {/* Step 3 */}
        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-navy-900">3. Passport Details</h2>
            <p className="text-xs text-slate-500">
              Your passport number is encrypted at rest (AES-256-GCM) and masked in all list views.
            </p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Passport Number</label>
                <input
                  type="text"
                  required
                  value={form.passportDetails.passportNumber}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      passportDetails: { ...form.passportDetails, passportNumber: e.target.value },
                    })
                  }
                  placeholder="e.g., Z4829104"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">
                  Issuing Country
                </label>
                <input
                  type="text"
                  required
                  value={form.passportDetails.issuingCountry}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      passportDetails: { ...form.passportDetails, issuingCountry: e.target.value },
                    })
                  }
                  placeholder="e.g., India"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Issue Date</label>
                <input
                  type="date"
                  required
                  value={form.passportDetails.issueDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      passportDetails: { ...form.passportDetails, issueDate: e.target.value },
                    })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">Expiry Date</label>
                <input
                  type="date"
                  required
                  value={form.passportDetails.expiryDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      passportDetails: { ...form.passportDetails, expiryDate: e.target.value },
                    })
                  }
                  className="input-field"
                />
              </div>
            </div>
          </div>
        )}

        {/* Step 4 */}
        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-navy-900">4. Travel Dates &amp; Purpose</h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">
                  Intended Arrival Date
                </label>
                <input
                  type="date"
                  required
                  value={form.travelDetails.intendedArrivalDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      travelDetails: {
                        ...form.travelDetails,
                        intendedArrivalDate: e.target.value,
                      },
                    })
                  }
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1">
                  Intended Departure Date
                </label>
                <input
                  type="date"
                  required
                  value={form.travelDetails.intendedDepartureDate}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      travelDetails: {
                        ...form.travelDetails,
                        intendedDepartureDate: e.target.value,
                      },
                    })
                  }
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">Travel Purpose</label>
              <textarea
                rows={3}
                required
                value={form.travelDetails.travelPurpose}
                onChange={(e) =>
                  setForm({
                    ...form,
                    travelDetails: { ...form.travelDetails, travelPurpose: e.target.value },
                  })
                }
                placeholder="Describe your planned itinerary, university program, business meetings, or employment role..."
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1">
                Accommodation / Host Address (Optional)
              </label>
              <input
                type="text"
                value={form.travelDetails.accommodationAddress}
                onChange={(e) =>
                  setForm({
                    ...form,
                    travelDetails: { ...form.travelDetails, accommodationAddress: e.target.value },
                  })
                }
                placeholder="Hotel name, university dorm, or host address"
                className="input-field"
              />
            </div>

            {getPassportExpiryWarning() && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <span>{getPassportExpiryWarning()}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-5 rounded-xl bg-slate-50 p-3.5 text-xs">
              <label className="flex items-center gap-2 font-medium text-navy-900">
                <input
                  type="checkbox"
                  checked={form.travelDetails.hasPriorVisas}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      travelDetails: { ...form.travelDetails, hasPriorVisas: e.target.checked },
                    })
                  }
                />
                I have held previous international visas
              </label>
              <label className="flex items-center gap-2 font-medium text-navy-900">
                <input
                  type="checkbox"
                  checked={form.travelDetails.priorRefusalHistory}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      travelDetails: {
                        ...form.travelDetails,
                        priorRefusalHistory: e.target.checked,
                      },
                    })
                  }
                />
                I have had a prior visa refusal
              </label>
            </div>
          </div>
        )}

        {/* Navigation / Save Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
          <div className="flex gap-2">
            {step > 1 && (
              <button type="button" onClick={() => setStep(step - 1)} className="btn-secondary text-xs">
                <ArrowLeft className="h-4 w-4" /> Previous
              </button>
            )}
            {step < 4 && (
              <button type="button" onClick={handleNextStep} className="btn-sky text-xs">
                Next Step <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSave(false)}
              className="btn-secondary text-xs"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              Save as Draft
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => handleSave(true)}
              className="btn-primary text-xs"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              Submit Application
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
