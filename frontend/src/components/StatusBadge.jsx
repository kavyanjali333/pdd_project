const STATUS_CLASSES = {
  Draft: 'bg-slate-100 text-slate-700 border-slate-200',
  Submitted: 'bg-skybrand-50 text-skybrand-700 border-skybrand-200',
  'Under Verification': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Documents Required': 'bg-amber-50 text-amber-800 border-amber-200',
  Processing: 'bg-blue-50 text-blue-800 border-blue-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Verified: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Needs Correction': 'bg-amber-50 text-amber-800 border-amber-200',
  'Missing Information': 'bg-rose-50 text-rose-700 border-rose-200',
  Pending: 'bg-slate-100 text-slate-700 border-slate-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Created: 'bg-skybrand-50 text-skybrand-700 border-skybrand-200',
  Failed: 'bg-rose-50 text-rose-700 border-rose-200',
  Refunded: 'bg-purple-50 text-purple-700 border-purple-200',
  Unpaid: 'bg-slate-100 text-slate-600 border-slate-200',
};

export default function StatusBadge({ status }) {
  const cls = STATUS_CLASSES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cls}`}
    >
      {status}
    </span>
  );
}
