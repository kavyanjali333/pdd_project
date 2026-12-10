import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import {
  CreditCard,
  Send,
  Trash2,
  ScanLine,
  ExternalLink,
  CheckCircle2,
  Printer,
  Loader2,
  Edit3,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { loadRazorpayCheckout } from '../utils/loadRazorpay';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import CountryFlag from '../components/CountryFlag';
import ApplicationTimeline from '../components/ApplicationTimeline';

export default function ApplicationDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [includeGovFee, setIncludeGovFee] = useState(true);
  const [activeReceipt, setActiveReceipt] = useState(null);

  useDocumentTitle(
    application ? `Application ${application.referenceNumber}` : 'Application Detail'
  );

  const loadDetail = async () => {
    try {
      const { data } = await api.get(`/applications/${id}`);
      setApplication(data.application);
      setDocuments(data.documents || []);
      setPayments(data.payments || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetail();
  }, [id]);

  const handleSubmitDraft = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/applications/${id}/submit`, {});
      showToast(data.message, 'success');
      await loadDetail();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteDraft = async () => {
    setBusy(true);
    try {
      await api.delete(`/applications/${id}`);
      showToast('Draft application deleted.', 'info');
      navigate('/dashboard');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
      setBusy(false);
    }
  };

  const handlePayNow = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/payments/create-order', {
        applicationId: id,
        includeGovernmentFeeEstimate: includeGovFee,
      });

      const { payment, checkoutConfig } = data;

      if (checkoutConfig.gatewayMode === 'razorpay_test') {
        const sdkLoaded = await loadRazorpayCheckout();
        if (!sdkLoaded || !window.Razorpay) {
          showToast(
            'Unable to load Razorpay Checkout SDK. Please check your network or disable ad-blockers.',
            'error'
          );
          return;
        }

        const rzp = new window.Razorpay({
          key: checkoutConfig.razorpayKeyId,
          amount: checkoutConfig.amountInSubunits,
          currency: checkoutConfig.currency,
          name: 'Hassle-Free Visa Assistance',
          description: `Visa Checkout (${application.referenceNumber})`,
          order_id: checkoutConfig.razorpayOrderId,
          prefill: checkoutConfig.prefill,
          modal: {
            ondismiss: () => {
              setBusy(false);
            },
          },
          handler: async (response) => {
            try {
              const verifyRes = await api.post('/payments/verify', {
                paymentId: payment._id,
                razorpayOrderId: response.razorpay_order_id,
                razorpayPaymentId: response.razorpay_payment_id,
                razorpaySignature: response.razorpay_signature,
              });
              showToast(verifyRes.data.message, 'success');
              setActiveReceipt(verifyRes.data.payment);
              await loadDetail();
            } catch (verifyErr) {
              showToast(getApiErrorMessage(verifyErr), 'error');
            } finally {
              setBusy(false);
            }
          },
        });
        rzp.open();
        return;
      }

      // Clearly labelled Demo Test Checkout completion (no raw card inputs collected)
      const verifyRes = await api.post('/payments/verify', {
        paymentId: payment._id,
        razorpayOrderId: checkoutConfig.razorpayOrderId,
      });
      showToast(`${verifyRes.data.message} (Demo Test Mode)`, 'success');
      setActiveReceipt(verifyRes.data.payment);
      await loadDetail();
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen label="Loading application tracking..." />;
  if (!application) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-xl font-bold text-navy-900">Application Not Found</h1>
        <Link to="/dashboard" className="btn-primary mt-4">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const totalFee =
    (includeGovFee ? application.estimatedGovernmentFeeUsd : 0) +
    application.estimatedServiceFeeUsd;

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <div className="card-surface p-6 flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-4">
          <CountryFlag
            isoCode={application.country?.isoCode || 'US'}
            name={application.country?.name}
            className="h-10 w-16 shrink-0"
          />
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-xs font-bold text-skybrand-700 bg-skybrand-50 px-2.5 py-1 rounded-lg">
                {application.referenceNumber}
              </span>
              <StatusBadge status={application.status} />
              <StatusBadge status={application.paymentStatus} />
            </div>
            <h1 className="mt-2 text-2xl font-extrabold text-navy-900">
              {application.country?.name} — {application.visaCategory} Visa
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Applicant: {application.personalInfo?.fullName} • Passport:{' '}
              {application.passportDetails?.passportNumberMasked}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {['Draft', 'Documents Required'].includes(application.status) && (
            <>
              <Link to={`/apply/${application._id}`} className="btn-secondary text-xs">
                <Edit3 className="h-3.5 w-3.5" /> Edit Form
              </Link>
              <button
                type="button"
                disabled={busy}
                onClick={handleSubmitDraft}
                className="btn-primary text-xs"
              >
                {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                Submit Now
              </button>
            </>
          )}
          {application.status === 'Draft' && (
            <button
              type="button"
              disabled={busy}
              onClick={handleDeleteDraft}
              className="btn-secondary text-xs text-rose-600 hover:bg-rose-50"
            >
              <Trash2 className="h-3.5 w-3.5" /> Delete Draft
            </button>
          )}
          {application.country?.officialPortalUrl && (
            <a
              href={application.country.officialPortalUrl}
              target="_blank"
              rel="noreferrer"
              className="btn-secondary text-xs"
            >
              Official Portal <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Visual Tracking Timeline */}
      <div className="card-surface p-6">
        <h2 className="text-lg font-bold text-navy-900 mb-4">Application Tracking Timeline</h2>
        <ApplicationTimeline
          currentStatus={application.status}
          history={application.statusHistory || []}
        />
      </div>

      {/* Documents & Payment Grid */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Linked Documents */}
        <div className="card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold text-navy-900">Uploaded Documents ({documents.length})</h2>
            <Link
              to={`/documents?applicationId=${application._id}`}
              className="btn-sky py-1.5 px-3 text-xs"
            >
              <ScanLine className="h-3.5 w-3.5" /> Upload &amp; Verify
            </Link>
          </div>

          {documents.length === 0 ? (
            <p className="text-sm text-slate-500">
              No documents attached yet. Upload your passport, photograph, and supporting documents
              for AI OCR verification.
            </p>
          ) : (
            <div className="space-y-3">
              {documents.map((doc) => (
                <div
                  key={doc._id}
                  className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-navy-900 truncate">
                      {doc.originalName}
                    </span>
                    <StatusBadge status={doc.verificationStatus} />
                  </div>
                  <p className="text-xs text-slate-500 capitalize mt-0.5">
                    {doc.documentType.replace(/_/g, ' ')} • OCR Mode: {doc.ocrResult?.ocrMode || 'standard'}
                  </p>
                  {doc.ocrResult?.issues?.length > 0 && (
                    <p className="mt-1.5 text-xs text-amber-800">
                      Issue: {doc.ocrResult.issues[0]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Fee Breakdown & Payment */}
        <div className="card-surface p-6 space-y-4">
          <h2 className="text-lg font-bold text-navy-900">Fee Breakdown &amp; Payment</h2>

          <div className="rounded-xl bg-slate-50 p-4 space-y-2.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Estimated Government Visa Fee</span>
              <span className="font-bold text-navy-900">
                ${application.estimatedGovernmentFeeUsd} USD
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Hassle-Free Assistance Service Fee</span>
              <span className="font-bold text-navy-900">
                ${application.estimatedServiceFeeUsd} USD
              </span>
            </div>
            <label className="flex items-center gap-2 pt-2 border-t border-slate-200 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={includeGovFee}
                onChange={(e) => setIncludeGovFee(e.target.checked)}
                disabled={application.paymentStatus === 'Paid'}
              />
              Include estimated government visa fee in checkout
            </label>
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-base font-extrabold text-navy-900">
              <span>Total Test Checkout</span>
              <span>${totalFee} USD</span>
            </div>
          </div>

          {application.paymentStatus !== 'Paid' ? (
            <div className="space-y-2.5">
              <button
                type="button"
                disabled={busy}
                onClick={handlePayNow}
                className="btn-primary w-full py-3"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                Pay in Razorpay Test Mode
              </button>
              <p className="text-[11px] text-slate-500 text-center">
                Runs in Razorpay Test / Demo Test Mode. Raw card numbers are never collected or
                stored.
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex items-center gap-2.5 text-sm text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" />
              <span className="font-semibold">Payment Completed</span>
            </div>
          )}

          {payments.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Receipts
              </p>
              {payments.map((p) => (
                <div
                  key={p._id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-3 text-xs"
                >
                  <div>
                    <span className="font-bold text-navy-900">{p.receiptNumber}</span>
                    <span className="ml-2 text-slate-500">${p.totalAmountUsd} USD</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={p.status} />
                    <button
                      type="button"
                      onClick={() => setActiveReceipt(p)}
                      className="text-skybrand-700 font-bold hover:underline"
                    >
                      View
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Printable Receipt Modal */}
      {activeReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <div className="card-surface max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-skybrand-600">Payment Receipt</p>
                <h3 className="text-lg font-extrabold text-navy-900">
                  {activeReceipt.receiptNumber}
                </h3>
              </div>
              <StatusBadge status={activeReceipt.status} />
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Application Ref</span>
                <span className="font-bold">{application.referenceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Gateway Mode</span>
                <span className="font-semibold">
                  {activeReceipt.gatewayMode === 'razorpay_test'
                    ? 'Razorpay Test Mode'
                    : 'Demo Test Mode'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Est. Government Fee</span>
                <span>${activeReceipt.estimatedGovernmentFeeUsd} USD</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Service Fee</span>
                <span>${activeReceipt.serviceFeeUsd} USD</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-navy-900">
                <span>Total Paid</span>
                <span>${activeReceipt.totalAmountUsd} USD</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
                <Printer className="h-3.5 w-3.5" /> Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setActiveReceipt(null)}
                className="btn-primary text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
