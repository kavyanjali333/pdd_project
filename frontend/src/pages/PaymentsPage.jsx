import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, Printer } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';

export default function PaymentsPage() {
  useDocumentTitle('Payments & Receipts');
  const { showToast } = useToast();
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    api
      .get('/payments/my')
      .then((res) => setPayments(res.data.payments || []))
      .catch((err) => showToast(getApiErrorMessage(err), 'error'))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          Billing &amp; Receipts
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">Payment History</h1>
        <p className="mt-1 text-sm text-slate-600">
          Estimated government fees and service fees are itemized separately. No card data is ever
          stored.
        </p>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading payment history..." />
      ) : payments.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No payments found"
          description="Open one of your visa applications to complete test-mode checkout and generate a receipt."
          action={
            <Link to="/dashboard" className="btn-primary text-xs">
              Go to Dashboard
            </Link>
          }
        />
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3.5 text-left">Receipt #</th>
                <th className="px-5 py-3.5 text-left">Application</th>
                <th className="px-5 py-3.5 text-left">Est. Govt Fee</th>
                <th className="px-5 py-3.5 text-left">Service Fee</th>
                <th className="px-5 py-3.5 text-left">Total</th>
                <th className="px-5 py-3.5 text-left">Status</th>
                <th className="px-5 py-3.5 text-right">Receipt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-mono font-bold text-navy-900">
                    {p.receiptNumber}
                  </td>
                  <td className="px-5 py-3.5">
                    {p.application?.referenceNumber} ({p.application?.country?.name})
                  </td>
                  <td className="px-5 py-3.5">${p.estimatedGovernmentFeeUsd} USD</td>
                  <td className="px-5 py-3.5">${p.serviceFeeUsd} USD</td>
                  <td className="px-5 py-3.5 font-bold text-navy-900">${p.totalAmountUsd} USD</td>
                  <td className="px-5 py-3.5">
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedReceipt(p)}
                      className="font-bold text-skybrand-700 hover:underline"
                    >
                      View Receipt
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4">
          <div className="card-surface max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-bold uppercase text-skybrand-600">Official Test Receipt</p>
                <h3 className="text-lg font-extrabold text-navy-900">
                  {selectedReceipt.receiptNumber}
                </h3>
              </div>
              <StatusBadge status={selectedReceipt.status} />
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Order ID</span>
                <span className="font-mono">{selectedReceipt.razorpayOrderId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Payment ID</span>
                <span className="font-mono">{selectedReceipt.razorpayPaymentId || 'N/A'}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Est. Government Fee</span>
                <span>${selectedReceipt.estimatedGovernmentFeeUsd} USD</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Service Fee</span>
                <span>${selectedReceipt.serviceFeeUsd} USD</span>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-extrabold text-navy-900">
                <span>Total</span>
                <span>${selectedReceipt.totalAmountUsd} USD</span>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2 no-print">
              <button type="button" onClick={() => window.print()} className="btn-secondary text-xs">
                <Printer className="h-3.5 w-3.5" /> Print
              </button>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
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
