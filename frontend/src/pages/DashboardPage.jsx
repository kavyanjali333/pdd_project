import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  PlusCircle,
  ScanLine,
  Sparkles,
  Scale,
  FileText,
  Clock,
  CheckCircle2,
  Bell,
  CreditCard,
  ArrowRight,
  UserCheck,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';
import StatusBadge from '../components/StatusBadge';
import CountryFlag from '../components/CountryFlag';
import { TRACKING_STAGES } from '../components/ApplicationTimeline';

export default function DashboardPage() {
  useDocumentTitle('User Dashboard');
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    api
      .get('/applications/dashboard-summary')
      .then((res) => setSummary(res.data))
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner fullScreen label="Loading your visa dashboard..." />;

  const stats = summary?.stats || {};
  const recentApps = summary?.recentApplications || [];
  const recentDocs = summary?.recentDocuments || [];
  const recentNotifs = summary?.recentNotifications || [];
  const recentPayments = summary?.recentPayments || [];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-8">
      {/* Welcome & Profile Summary */}
      <div className="card-surface p-6 sm:p-8 bg-gradient-to-r from-navy-900 to-navy-800 text-white">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-skybrand-200">
              <UserCheck className="h-3.5 w-3.5" /> Applicant Workspace
            </span>
            <h1 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              Welcome back, {user?.fullName}
            </h1>
            <p className="mt-1 text-sm text-slate-300">
              {user?.email}
              {user?.nationality ? ` • Nationality: ${user.nationality}` : ''}
              {user?.passportNumberMasked ? ` • Passport: ${user.passportNumberMasked}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link to="/apply" className="btn-sky text-xs">
              <PlusCircle className="h-4 w-4" /> New Application
            </Link>
            <Link to="/documents" className="btn-secondary text-xs">
              <ScanLine className="h-4 w-4" /> Verify Documents
            </Link>
            <Link to="/profile" className="btn-secondary text-xs">
              Manage Profile
            </Link>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: 'Total Applications',
            value: stats.totalApplications ?? 0,
            icon: FileText,
            color: 'bg-skybrand-50 text-skybrand-700',
          },
          {
            label: 'Pending / In Review',
            value: stats.pendingApplications ?? 0,
            icon: Clock,
            color: 'bg-amber-50 text-amber-700',
          },
          {
            label: 'Completed',
            value: stats.completedApplications ?? 0,
            icon: CheckCircle2,
            color: 'bg-emerald-50 text-emerald-700',
          },
          {
            label: 'Unread Notifications',
            value: stats.unreadNotifications ?? 0,
            icon: Bell,
            color: 'bg-indigo-50 text-indigo-700',
          },
        ].map((kpi) => (
          <div key={kpi.label} className="card-surface p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500">{kpi.label}</span>
              <div className={`flex h-9 w-9 items-center justify-center rounded-xl ${kpi.color}`}>
                <kpi.icon className="h-4 w-4" />
              </div>
            </div>
            <p className="mt-3 text-3xl font-extrabold text-navy-900">{kpi.value}</p>
          </div>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { to: '/apply', icon: PlusCircle, title: 'Start Visa Form', desc: 'Save draft or submit' },
          { to: '/documents', icon: ScanLine, title: 'AI OCR Check', desc: 'Scan passport or bank statement' },
          { to: '/eligibility', icon: Sparkles, title: 'Readiness Score', desc: 'Assess visa readiness' },
          { to: '/compare', icon: Scale, title: 'Compare Countries', desc: 'Compare fees & timelines' },
        ].map((q) => (
          <Link
            key={q.to}
            to={q.to}
            className="card-surface flex items-center gap-3.5 p-4 transition hover:border-skybrand-300 hover:bg-skybrand-50/40"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-skybrand-400 shrink-0">
              <q.icon className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-navy-900">{q.title}</p>
              <p className="text-xs text-slate-500">{q.desc}</p>
            </div>
          </Link>
        ))}
      </div>

      {/* Recent Applications + Notifications */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-navy-900">
              Recent Applications &amp; Tracking
            </h2>
            <Link to="/apply" className="text-xs font-bold text-skybrand-700 hover:underline">
              + New Application
            </Link>
          </div>

          {recentApps.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No visa applications yet"
              description="Start your first application to save drafts, run AI document checks, and track your timeline."
              action={
                <Link to="/apply" className="btn-primary text-xs">
                  Create Application
                </Link>
              }
            />
          ) : (
            <div className="space-y-3">
              {recentApps.map((app, index) => {
                const stageIdx = Math.max(0, TRACKING_STAGES.indexOf(app.status));
                const progressPct = Math.round(((stageIdx + 1) / TRACKING_STAGES.length) * 100);
                const latestNote =
                  app.statusHistory?.length > 0
                    ? app.statusHistory[app.statusHistory.length - 1]?.comment
                    : '';
                return (
                  <Link
                    key={app._id}
                    to={`/applications/${app._id}`}
                    className="card-surface block p-4 transition hover:border-skybrand-300"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div className="flex items-center gap-3.5">
                        <CountryFlag
                          isoCode={app.country?.isoCode || 'US'}
                          name={app.country?.name}
                          className="h-8 w-12"
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-navy-900">
                              {app.country?.name} — {app.visaCategory}
                            </span>
                            <span className="text-xs font-mono text-slate-500">
                              {app.referenceNumber}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">
                            Updated {new Date(app.updatedAt).toLocaleDateString()} • Payment:{' '}
                            {app.paymentStatus}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <StatusBadge status={app.status} />
                        <ArrowRight className="h-4 w-4 text-slate-400" />
                      </div>
                    </div>

                    {index === 0 && (
                      <div className="mt-3.5 border-t border-slate-100 pt-3">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 mb-1.5">
                          <span>Tracking Progress: {app.status}</span>
                          <span>
                            Stage {stageIdx + 1} of {TRACKING_STAGES.length} ({progressPct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-skybrand-600 transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        {latestNote && (
                          <p className="mt-1.5 text-[11px] text-slate-600 truncate">
                            Latest note: {latestNote}
                          </p>
                        )}
                      </div>
                    )}
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        {/* Notifications */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-navy-900">Notifications</h2>
            <Link to="/notifications" className="text-xs font-bold text-skybrand-700 hover:underline">
              View All
            </Link>
          </div>
          {recentNotifs.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications"
              description="Status updates and OCR pre-check alerts will appear here."
            />
          ) : (
            <div className="card-surface divide-y divide-slate-100">
              {recentNotifs.slice(0, 5).map((n) => (
                <div key={n._id} className={`p-4 ${n.isRead ? '' : 'bg-skybrand-50/40'}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-navy-900">{n.title}</p>
                    {!n.isRead && (
                      <span className="h-2 w-2 rounded-full bg-skybrand-600 shrink-0" />
                    )}
                  </div>
                  <p className="mt-1 text-xs text-slate-600 line-clamp-2">{n.message}</p>
                  <p className="mt-1 text-[10px] text-slate-400">
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Document OCR Results + Payment History */}
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-navy-900">Recent AI Document Checks</h2>
            <Link to="/documents" className="text-xs font-bold text-skybrand-700 hover:underline">
              Upload / Manage
            </Link>
          </div>
          {recentDocs.length === 0 ? (
            <EmptyState
              icon={ScanLine}
              title="No documents uploaded"
              description="Upload your passport, photo, or bank statement for instant AI OCR pre-verification."
              action={
                <Link to="/documents" className="btn-secondary text-xs">
                  Verify a Document
                </Link>
              }
            />
          ) : (
            <div className="card-surface divide-y divide-slate-100">
              {recentDocs.slice(0, 5).map((doc) => (
                <div key={doc._id} className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-navy-900">{doc.originalName}</p>
                    <p className="text-xs text-slate-500 capitalize">
                      {doc.documentType.replace(/_/g, ' ')} •{' '}
                      {Math.round((doc.sizeBytes || 0) / 1024)} KB •{' '}
                      {doc.ocrResult?.ocrMode || 'OCR'}
                    </p>
                    {doc.ocrResult?.issues?.length > 0 && (
                      <p className="mt-1 truncate text-[11px] text-amber-700">
                        {doc.ocrResult.issues[0]}
                      </p>
                    )}
                  </div>
                  <StatusBadge status={doc.verificationStatus} />
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-extrabold text-navy-900">Payment History</h2>
            <Link to="/payments" className="text-xs font-bold text-skybrand-700 hover:underline">
              All Receipts
            </Link>
          </div>
          {recentPayments.length === 0 ? (
            <EmptyState
              icon={CreditCard}
              title="No payments recorded"
              description="Payment receipts from application checkouts will appear here."
            />
          ) : (
            <div className="card-surface divide-y divide-slate-100">
              {recentPayments.slice(0, 5).map((p) => (
                <div key={p._id} className="flex items-center justify-between gap-3 p-4">
                  <div>
                    <p className="text-sm font-bold text-navy-900">{p.receiptNumber}</p>
                    <p className="text-xs text-slate-500">
                      Total: ${p.totalAmountUsd} USD (Govt Est. ${p.estimatedGovernmentFeeUsd} +
                      Service ${p.serviceFeeUsd})
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
