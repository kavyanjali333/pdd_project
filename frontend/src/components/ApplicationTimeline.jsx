import { Check, Clock, AlertTriangle } from 'lucide-react';

export const TRACKING_STAGES = [
  'Draft',
  'Submitted',
  'Under Verification',
  'Documents Required',
  'Processing',
  'Completed',
];

export default function ApplicationTimeline({ currentStatus = 'Draft', history = [] }) {
  const currentIdx = TRACKING_STAGES.indexOf(currentStatus);

  return (
    <div className="space-y-6">
      {/* Horizontal visual stepper */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {TRACKING_STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIdx || (currentStatus === 'Completed' && idx === currentIdx);
          const isCurrent = idx === currentIdx && currentStatus !== 'Completed';
          const isWarning = stage === 'Documents Required' && currentStatus === 'Documents Required';

          return (
            <div
              key={stage}
              className={`relative rounded-xl border p-3 transition ${
                isWarning
                  ? 'border-amber-300 bg-amber-50'
                  : isCompleted
                    ? 'border-emerald-200 bg-emerald-50/60'
                    : isCurrent
                      ? 'border-skybrand-400 bg-skybrand-50 shadow-sm'
                      : 'border-slate-200 bg-slate-50/50'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    isWarning
                      ? 'bg-amber-500 text-white'
                      : isCompleted
                        ? 'bg-emerald-600 text-white'
                        : isCurrent
                          ? 'bg-skybrand-600 text-white'
                          : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {isWarning ? (
                    <AlertTriangle className="h-3.5 w-3.5" />
                  ) : isCompleted ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : isCurrent ? (
                    <Clock className="h-3.5 w-3.5" />
                  ) : (
                    idx + 1
                  )}
                </span>
                <span className="text-xs font-semibold text-navy-900 leading-tight">{stage}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* History log */}
      {history.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">
            Status History &amp; Coordinator Notes
          </h4>
          <ul className="space-y-3">
            {[...history].reverse().map((item, i) => (
              <li key={i} className="flex items-start gap-3 text-sm">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-skybrand-600 shrink-0" />
                <div className="flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-navy-900">{item.status}</span>
                    <span className="text-xs text-slate-500">
                      {item.changedAt ? new Date(item.changedAt).toLocaleString() : ''}
                    </span>
                  </div>
                  {item.comment && <p className="mt-0.5 text-xs text-slate-600">{item.comment}</p>}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
