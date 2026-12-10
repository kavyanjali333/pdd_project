import { useState, useEffect } from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  AreaChart,
  Area,
} from 'recharts';
import {
  Users,
  FileText,
  Clock,
  CheckCircle2,
  Globe2,
  CreditCard,
  Bell,
  Plus,
  Trash2,
  Send,
  Shield,
  Search,
  Eye,
  Edit3,
  X,
} from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import LoadingSpinner from '../components/LoadingSpinner';
import StatusBadge from '../components/StatusBadge';
import ApplicationTimeline, { TRACKING_STAGES } from '../components/ApplicationTimeline';

const TABS = [
  { id: 'analytics', label: 'Analytics' },
  { id: 'applications', label: 'Applications' },
  { id: 'users', label: 'Users' },
  { id: 'countries', label: 'Countries' },
  { id: 'visas', label: 'Visa Types & Docs' },
  { id: 'payments', label: 'Payments' },
  { id: 'notifications', label: 'Notifications' },
];

export default function AdminDashboardPage() {
  useDocumentTitle('Admin Dashboard');
  const { showToast } = useToast();
  const [tab, setTab] = useState('analytics');
  const [loading, setLoading] = useState(true);

  const [analytics, setAnalytics] = useState(null);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [countries, setCountries] = useState([]);
  const [visaTypes, setVisaTypes] = useState([]);
  const [requirements, setRequirements] = useState([]);
  const [payments, setPayments] = useState([]);
  const [notifications, setNotifications] = useState([]);

  // Application review modal state
  const [selectedApp, setSelectedApp] = useState(null);
  const [selectedAppDocs, setSelectedAppDocs] = useState([]);
  const [reviewLoading, setReviewLoading] = useState(false);
  const [appSearch, setAppSearch] = useState('');
  const [appStatusFilter, setAppStatusFilter] = useState('All');
  const [statusUpdate, setStatusUpdate] = useState({ status: 'Under Verification', comment: '' });
  const [docReviewNotes, setDocReviewNotes] = useState({});

  // Country create/edit form
  const [editingCountryId, setEditingCountryId] = useState(null);
  const [newCountry, setNewCountry] = useState({
    name: '',
    slug: '',
    isoCode: '',
    region: 'Europe',
    capital: '',
    officialPortalUrl: 'https://example.gov',
    description: '',
    startingFeeUsd: 95,
  });

  // New visa type form
  const [newVisa, setNewVisa] = useState({
    country: '',
    category: 'Tourist',
    title: '',
    visaCode: '',
    description: '',
    estimatedGovernmentFeeUsd: 100,
    estimatedServiceFeeUsd: 49,
    estimatedProcessingDaysMin: 10,
    estimatedProcessingDaysMax: 20,
  });

  // New requirement form
  const [newReq, setNewReq] = useState({
    country: '',
    visaType: '',
    documentType: 'passport',
    title: '',
    description: '',
    isMandatory: true,
  });

  // Broadcast notification form
  const [notifForm, setNotifForm] = useState({ userId: 'all', title: '', message: '' });

  const loadAnalytics = async () => {
    const { data } = await api.get('/admin/analytics');
    setAnalytics(data);
  };

  const loadTabData = async (activeTab) => {
    setLoading(true);
    try {
      if (activeTab === 'analytics') await loadAnalytics();
      else if (activeTab === 'applications') {
        const params = new URLSearchParams();
        if (appStatusFilter !== 'All') params.set('status', appStatusFilter);
        if (appSearch.trim()) params.set('search', appSearch.trim());
        const { data } = await api.get(`/admin/applications?${params.toString()}`);
        setApplications(data.applications || []);
      } else if (activeTab === 'users') {
        const { data } = await api.get('/admin/users');
        setUsers(data.users || []);
      } else if (activeTab === 'countries') {
        const { data } = await api.get('/admin/countries');
        setCountries(data.countries || []);
      } else if (activeTab === 'visas') {
        const [cRes, vRes, rRes] = await Promise.all([
          api.get('/admin/countries'),
          api.get('/admin/visa-types'),
          api.get('/admin/requirements'),
        ]);
        setCountries(cRes.data.countries || []);
        setVisaTypes(vRes.data.visaTypes || []);
        setRequirements(rRes.data.requirements || []);
      } else if (activeTab === 'payments') {
        const { data } = await api.get('/admin/payments');
        setPayments(data.payments || []);
      } else if (activeTab === 'notifications') {
        const [nRes, uRes] = await Promise.all([
          api.get('/admin/notifications'),
          api.get('/admin/users'),
        ]);
        setNotifications(nRes.data.notifications || []);
        setUsers(uRes.data.users || []);
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTabData(tab);
  }, [tab]);

  const openApplicationReview = async (app) => {
    setSelectedApp(app);
    setStatusUpdate({ status: app.status, comment: '' });
    setSelectedAppDocs([]);
    setReviewLoading(true);
    try {
      const { data } = await api.get(`/applications/${app._id}`);
      setSelectedApp(data.application);
      setSelectedAppDocs(data.documents || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setReviewLoading(false);
    }
  };

  const handleReviewDocument = async (docId, verificationStatus) => {
    try {
      const note = docReviewNotes[docId] || '';
      const { data } = await api.patch(`/admin/documents/${docId}/review`, {
        verificationStatus,
        adminReviewNote: note,
      });
      setSelectedAppDocs((prev) => prev.map((d) => (d._id === docId ? data.document : d)));
      showToast(`Document marked as ${verificationStatus}.`, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleOpenSecureDoc = async (docId) => {
    try {
      const response = await api.get(`/documents/${docId}/file`, { responseType: 'blob' });
      const blobUrl = URL.createObjectURL(response.data);
      window.open(blobUrl, '_blank', 'noopener,noreferrer');
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not open file.'), 'error');
    }
  };

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    try {
      const { data } = await api.patch(
        `/admin/applications/${selectedApp._id}/status`,
        statusUpdate
      );
      showToast(data.message, 'success');
      setSelectedApp(null);
      await loadTabData('applications');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleToggleUserActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      showToast(`User ${u.isActive ? 'disabled' : 'activated'}.`, 'success');
      await loadTabData('users');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleToggleUserRole = async (u) => {
    const nextRole = u.role === 'admin' ? 'user' : 'admin';
    try {
      await api.patch(`/admin/users/${u._id}`, { role: nextRole });
      showToast(`Role updated to ${nextRole}.`, 'success');
      await loadTabData('users');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleSaveCountry = async (e) => {
    e.preventDefault();
    try {
      if (editingCountryId) {
        await api.put(`/admin/countries/${editingCountryId}`, newCountry);
        showToast('Country updated.', 'success');
      } else {
        await api.post('/admin/countries', newCountry);
        showToast('Country created.', 'success');
      }
      setEditingCountryId(null);
      setNewCountry({
        name: '',
        slug: '',
        isoCode: '',
        region: 'Europe',
        capital: '',
        officialPortalUrl: 'https://example.gov',
        description: '',
        startingFeeUsd: 95,
      });
      await loadTabData('countries');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDeleteVisaType = async (id) => {
    try {
      await api.delete(`/admin/visa-types/${id}`);
      showToast('Visa category deleted.', 'info');
      await loadTabData('visas');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDeleteCountry = async (id) => {
    try {
      await api.delete(`/admin/countries/${id}`);
      showToast('Country removed.', 'info');
      await loadTabData('countries');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateVisaType = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/visa-types', newVisa);
      showToast('Visa type added.', 'success');
      await loadTabData('visas');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleCreateRequirement = async (e) => {
    e.preventDefault();
    try {
      await api.post('/admin/requirements', newReq);
      showToast('Document requirement added.', 'success');
      await loadTabData('visas');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleDeleteRequirement = async (id) => {
    try {
      await api.delete(`/admin/requirements/${id}`);
      showToast('Requirement deleted.', 'info');
      await loadTabData('visas');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handlePaymentRefund = async (p) => {
    try {
      await api.patch(`/admin/payments/${p._id}`, { status: 'Refunded' });
      showToast('Payment marked as Refunded.', 'success');
      await loadTabData('payments');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const handleSendNotification = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/admin/notifications/send', notifForm);
      showToast(data.message, 'success');
      setNotifForm({ userId: 'all', title: '', message: '' });
      await loadTabData('notifications');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-skybrand-600">
            <Shield className="h-3.5 w-3.5" /> Administrator Console
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-navy-900">
            Visa Operations &amp; Analytics
          </h1>
        </div>

        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-navy-900 text-white'
                  : 'text-slate-600 hover:bg-skybrand-50 hover:text-navy-900'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label={`Loading ${tab}...`} />
      ) : (
        <>
          {/* ANALYTICS TAB */}
          {tab === 'analytics' && analytics && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
                {[
                  { label: 'Total Users', val: analytics.kpis.totalUsers, icon: Users },
                  { label: 'Applications', val: analytics.kpis.totalApplications, icon: FileText },
                  { label: 'Pending Review', val: analytics.kpis.pendingApplications, icon: Clock },
                  { label: 'Completed', val: analytics.kpis.completedApplications, icon: CheckCircle2 },
                  { label: 'Countries', val: analytics.kpis.totalCountries, icon: Globe2 },
                  {
                    label: 'Revenue (Test)',
                    val: `$${analytics.kpis.totalRevenueUsd}`,
                    icon: CreditCard,
                  },
                ].map((k) => (
                  <div key={k.label} className="card-surface p-4">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>{k.label}</span>
                      <k.icon className="h-4 w-4 text-skybrand-600" />
                    </div>
                    <p className="mt-2 text-2xl font-extrabold text-navy-900">{k.val}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div className="card-surface p-6">
                  <h2 className="text-base font-bold text-navy-900 mb-4">
                    Applications by Status
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.charts.byStatus}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="status" tick={{ fontSize: 10 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Bar dataKey="count" fill="#0284C7" radius={[6, 6, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="card-surface p-6">
                  <h2 className="text-base font-bold text-navy-900 mb-4">
                    Top Destinations &amp; Monthly Submissions
                  </h2>
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={
                          analytics.charts.byCountry.length > 0
                            ? analytics.charts.byCountry
                            : [{ name: 'No Data', count: 0 }]
                        }
                      >
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="count"
                          stroke="#0F294A"
                          fill="#BAE6FD"
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* APPLICATIONS TAB */}
          {tab === 'applications' && (
            <div className="space-y-4">
              <div className="card-surface p-4 flex flex-wrap items-center gap-3">
                <div className="relative flex-1 min-w-[220px]">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={appSearch}
                    onChange={(e) => setAppSearch(e.target.value)}
                    placeholder="Search reference #, applicant name, or email..."
                    className="input-field pl-9 py-2 text-xs"
                  />
                </div>
                <select
                  value={appStatusFilter}
                  onChange={(e) => setAppStatusFilter(e.target.value)}
                  className="input-field w-auto py-2 text-xs"
                >
                  <option value="All">All Statuses</option>
                  {TRACKING_STAGES.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => loadTabData('applications')}
                  className="btn-primary py-2 px-4 text-xs"
                >
                  Apply Filter
                </button>
              </div>

              <div className="card-surface overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3.5 text-left">Ref #</th>
                      <th className="px-4 py-3.5 text-left">Applicant</th>
                      <th className="px-4 py-3.5 text-left">Destination &amp; Visa</th>
                      <th className="px-4 py-3.5 text-left">Status</th>
                      <th className="px-4 py-3.5 text-left">Payment</th>
                      <th className="px-4 py-3.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {applications.map((app) => (
                      <tr key={app._id} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3.5 font-mono font-bold text-navy-900">
                          {app.referenceNumber}
                        </td>
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-navy-900">{app.personalInfo?.fullName}</p>
                          <p className="text-slate-500">{app.user?.email}</p>
                        </td>
                        <td className="px-4 py-3.5">
                          {app.country?.name} ({app.visaCategory})
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={app.status} />
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={app.paymentStatus} />
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => openApplicationReview(app)}
                            className="btn-sky py-1.5 px-3 text-xs"
                          >
                            <Eye className="h-3.5 w-3.5" /> Review &amp; Update
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* USERS TAB */}
          {tab === 'users' && (
            <div className="card-surface overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3.5 text-left">Name</th>
                    <th className="px-4 py-3.5 text-left">Email</th>
                    <th className="px-4 py-3.5 text-left">Role</th>
                    <th className="px-4 py-3.5 text-left">Status</th>
                    <th className="px-4 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {users.map((u) => (
                    <tr key={u._id}>
                      <td className="px-4 py-3.5 font-bold text-navy-900">{u.fullName}</td>
                      <td className="px-4 py-3.5 text-slate-600">{u.email}</td>
                      <td className="px-4 py-3.5 uppercase font-semibold">{u.role}</td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={u.isActive ? 'Verified' : 'Failed'} />
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => handleToggleUserRole(u)}
                          className="btn-secondary py-1 px-2.5 text-[11px]"
                        >
                          Toggle Role
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggleUserActive(u)}
                          className="btn-secondary py-1 px-2.5 text-[11px]"
                        >
                          {u.isActive ? 'Disable' : 'Enable'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* COUNTRIES TAB */}
          {tab === 'countries' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <form onSubmit={handleSaveCountry} className="card-surface p-5 space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                    <Plus className="h-4 w-4 text-skybrand-600" />{' '}
                    {editingCountryId ? 'Edit Country' : 'Add Country'}
                  </h2>
                  {editingCountryId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCountryId(null);
                        setNewCountry({
                          name: '',
                          slug: '',
                          isoCode: '',
                          region: 'Europe',
                          capital: '',
                          officialPortalUrl: 'https://example.gov',
                          description: '',
                          startingFeeUsd: 95,
                        });
                      }}
                      className="text-xs font-semibold text-slate-500 hover:text-navy-900"
                    >
                      Cancel Edit
                    </button>
                  )}
                </div>
                <input
                  type="text"
                  required
                  placeholder="Country Name (e.g., Netherlands)"
                  value={newCountry.name}
                  onChange={(e) => setNewCountry({ ...newCountry, name: e.target.value })}
                  className="input-field"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    required
                    placeholder="Slug (netherlands)"
                    value={newCountry.slug}
                    onChange={(e) => setNewCountry({ ...newCountry, slug: e.target.value })}
                    className="input-field"
                  />
                  <input
                    type="text"
                    required
                    placeholder="ISO (NL)"
                    value={newCountry.isoCode}
                    onChange={(e) => setNewCountry({ ...newCountry, isoCode: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newCountry.region}
                    onChange={(e) => setNewCountry({ ...newCountry, region: e.target.value })}
                    className="input-field"
                  >
                    <option value="Europe">Europe</option>
                    <option value="North America">North America</option>
                    <option value="Asia">Asia</option>
                    <option value="Middle East">Middle East</option>
                    <option value="Oceania">Oceania</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    placeholder="Est. Fee USD"
                    value={newCountry.startingFeeUsd}
                    onChange={(e) =>
                      setNewCountry({ ...newCountry, startingFeeUsd: Number(e.target.value) })
                    }
                    className="input-field"
                  />
                </div>
                <input
                  type="url"
                  required
                  placeholder="Official Government Portal URL"
                  value={newCountry.officialPortalUrl}
                  onChange={(e) =>
                    setNewCountry({ ...newCountry, officialPortalUrl: e.target.value })
                  }
                  className="input-field"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Short description..."
                  value={newCountry.description}
                  onChange={(e) => setNewCountry({ ...newCountry, description: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full text-xs">
                  {editingCountryId ? 'Update Country' : 'Add Country'}
                </button>
              </form>

              <div className="lg:col-span-2 card-surface overflow-x-auto">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h3 className="text-sm font-bold text-navy-900">
                    Countries Directory ({countries.length})
                  </h3>
                </div>
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">Country</th>
                      <th className="px-4 py-3 text-left">Region</th>
                      <th className="px-4 py-3 text-left">Est. Starting Fee</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {countries.map((c) => (
                      <tr key={c._id}>
                        <td className="px-4 py-3 font-bold text-navy-900">
                          {c.name} ({c.isoCode})
                        </td>
                        <td className="px-4 py-3">{c.region}</td>
                        <td className="px-4 py-3">${c.startingFeeUsd} USD</td>
                        <td className="px-4 py-3 text-right space-x-3">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCountryId(c._id);
                              setNewCountry({
                                name: c.name,
                                slug: c.slug,
                                isoCode: c.isoCode,
                                region: c.region,
                                capital: c.capital || '',
                                officialPortalUrl: c.officialPortalUrl,
                                description: c.description,
                                startingFeeUsd: c.startingFeeUsd,
                              });
                            }}
                            className="text-skybrand-700 hover:text-skybrand-900"
                            title="Edit Country"
                          >
                            <Edit3 className="h-4 w-4 inline" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCountry(c._id)}
                            className="text-rose-600 hover:text-rose-800"
                            title="Delete Country"
                          >
                            <Trash2 className="h-4 w-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* VISA TYPES & REQUIREMENTS TAB */}
          {tab === 'visas' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <form onSubmit={handleCreateVisaType} className="card-surface p-5 space-y-3">
                <h2 className="text-base font-bold text-navy-900">Add Visa Category</h2>
                <select
                  required
                  value={newVisa.country}
                  onChange={(e) => setNewVisa({ ...newVisa, country: e.target.value })}
                  className="input-field"
                >
                  <option value="">Select Country</option>
                  {countries.map((c) => (
                    <option key={c._id} value={c._id}>
                      {c.name}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={newVisa.category}
                    onChange={(e) => setNewVisa({ ...newVisa, category: e.target.value })}
                    className="input-field"
                  >
                    <option value="Tourist">Tourist</option>
                    <option value="Student">Student</option>
                    <option value="Business">Business</option>
                    <option value="Work">Work</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Title (e.g., Digital Nomad)"
                    value={newVisa.title}
                    onChange={(e) => setNewVisa({ ...newVisa, title: e.target.value })}
                    className="input-field"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-0.5">Est. Govt Fee ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={newVisa.estimatedGovernmentFeeUsd}
                      onChange={(e) =>
                        setNewVisa({ ...newVisa, estimatedGovernmentFeeUsd: Number(e.target.value) })
                      }
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-0.5">Service Fee ($)</label>
                    <input
                      type="number"
                      min={0}
                      value={newVisa.estimatedServiceFeeUsd}
                      onChange={(e) =>
                        setNewVisa({ ...newVisa, estimatedServiceFeeUsd: Number(e.target.value) })
                      }
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-0.5">Min Days</label>
                    <input
                      type="number"
                      min={1}
                      value={newVisa.estimatedProcessingDaysMin}
                      onChange={(e) =>
                        setNewVisa({ ...newVisa, estimatedProcessingDaysMin: Number(e.target.value) })
                      }
                      className="input-field py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-500 mb-0.5">Max Days</label>
                    <input
                      type="number"
                      min={1}
                      value={newVisa.estimatedProcessingDaysMax}
                      onChange={(e) =>
                        setNewVisa({ ...newVisa, estimatedProcessingDaysMax: Number(e.target.value) })
                      }
                      className="input-field py-2 text-xs"
                    />
                  </div>
                </div>
                <textarea
                  required
                  rows={2}
                  placeholder="Visa description..."
                  value={newVisa.description}
                  onChange={(e) => setNewVisa({ ...newVisa, description: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-primary text-xs">
                  Save Visa Category
                </button>
              </form>

              <form onSubmit={handleCreateRequirement} className="card-surface p-5 space-y-3">
                <h2 className="text-base font-bold text-navy-900">Add Document Requirement</h2>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    required
                    value={newReq.country}
                    onChange={(e) => setNewReq({ ...newReq, country: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Country</option>
                    {countries.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={newReq.visaType}
                    onChange={(e) => setNewReq({ ...newReq, visaType: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Visa Type</option>
                    {visaTypes
                      .filter((v) => !newReq.country || v.country?._id === newReq.country)
                      .map((v) => (
                        <option key={v._id} value={v._id}>
                          {v.country?.name} — {v.category}
                        </option>
                      ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2 items-center">
                  <select
                    value={newReq.documentType}
                    onChange={(e) => setNewReq({ ...newReq, documentType: e.target.value })}
                    className="input-field"
                  >
                    <option value="passport">Passport</option>
                    <option value="photograph">Photograph</option>
                    <option value="bank_statement">Bank Statement</option>
                    <option value="invitation_letter">Invitation Letter</option>
                    <option value="employment_letter">Employment Letter</option>
                    <option value="travel_itinerary">Travel Itinerary</option>
                    <option value="admission_letter">Admission Letter</option>
                    <option value="health_insurance">Health Insurance</option>
                    <option value="other">Other</option>
                  </select>
                  <label className="flex items-center gap-2 text-xs font-semibold text-navy-900 px-2">
                    <input
                      type="checkbox"
                      checked={newReq.isMandatory}
                      onChange={(e) => setNewReq({ ...newReq, isMandatory: e.target.checked })}
                    />
                    Mandatory Document
                  </label>
                </div>
                <input
                  type="text"
                  required
                  placeholder="Document Title (e.g., Police Clearance)"
                  value={newReq.title}
                  onChange={(e) => setNewReq({ ...newReq, title: e.target.value })}
                  className="input-field"
                />
                <textarea
                  required
                  rows={2}
                  placeholder="Requirement instructions..."
                  value={newReq.description}
                  onChange={(e) => setNewReq({ ...newReq, description: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-sky text-xs">
                  Add Requirement
                </button>
              </form>

              <div className="lg:col-span-2 card-surface overflow-x-auto">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h3 className="text-sm font-bold text-navy-900">
                    Configured Visa Categories ({visaTypes.length})
                  </h3>
                </div>
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">Country / Category</th>
                      <th className="px-4 py-3 text-left">Title</th>
                      <th className="px-4 py-3 text-left">Govt / Service Fee</th>
                      <th className="px-4 py-3 text-left">Processing</th>
                      <th className="px-4 py-3 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visaTypes.slice(0, 25).map((v) => (
                      <tr key={v._id}>
                        <td className="px-4 py-3 font-semibold">
                          {v.country?.name} — {v.category}
                        </td>
                        <td className="px-4 py-3 text-navy-900">{v.title}</td>
                        <td className="px-4 py-3">
                          ${v.estimatedGovernmentFeeUsd} / ${v.estimatedServiceFeeUsd} USD
                        </td>
                        <td className="px-4 py-3">
                          {v.estimatedProcessingDaysMin}-{v.estimatedProcessingDaysMax} days
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteVisaType(v._id)}
                            className="text-rose-600"
                          >
                            <Trash2 className="h-4 w-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="lg:col-span-2 card-surface overflow-x-auto">
                <div className="border-b border-slate-100 px-4 py-3">
                  <h3 className="text-sm font-bold text-navy-900">
                    Document Requirements ({requirements.length})
                  </h3>
                </div>
                <table className="min-w-full divide-y divide-slate-200 text-xs">
                  <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 text-left">Country / Visa</th>
                      <th className="px-4 py-3 text-left">Document</th>
                      <th className="px-4 py-3 text-left">Mandatory</th>
                      <th className="px-4 py-3 text-right">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {requirements.slice(0, 25).map((r) => (
                      <tr key={r._id}>
                        <td className="px-4 py-3">
                          {r.country?.name} — {r.visaType?.category}
                        </td>
                        <td className="px-4 py-3 font-semibold text-navy-900">{r.title}</td>
                        <td className="px-4 py-3">{r.isMandatory ? 'Yes' : 'Optional'}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteRequirement(r._id)}
                            className="text-rose-600"
                          >
                            <Trash2 className="h-4 w-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PAYMENTS TAB */}
          {tab === 'payments' && (
            <div className="card-surface overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-xs">
                <thead className="bg-slate-50 font-bold uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 text-left">Receipt</th>
                    <th className="px-4 py-3 text-left">User</th>
                    <th className="px-4 py-3 text-left">Application</th>
                    <th className="px-4 py-3 text-left">Amount</th>
                    <th className="px-4 py-3 text-left">Status</th>
                    <th className="px-4 py-3 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((p) => (
                    <tr key={p._id}>
                      <td className="px-4 py-3 font-mono font-bold">{p.receiptNumber}</td>
                      <td className="px-4 py-3">{p.user?.email}</td>
                      <td className="px-4 py-3">{p.application?.referenceNumber}</td>
                      <td className="px-4 py-3 font-bold">${p.totalAmountUsd} USD</td>
                      <td className="px-4 py-3">
                        <StatusBadge status={p.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        {p.status === 'Paid' && (
                          <button
                            type="button"
                            onClick={() => handlePaymentRefund(p)}
                            className="btn-secondary py-1 px-2.5 text-[11px]"
                          >
                            Mark Refunded
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* NOTIFICATIONS TAB */}
          {tab === 'notifications' && (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
              <form onSubmit={handleSendNotification} className="card-surface p-5 space-y-3">
                <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                  <Bell className="h-4 w-4 text-skybrand-600" /> Send Notification
                </h2>
                <select
                  value={notifForm.userId}
                  onChange={(e) => setNotifForm({ ...notifForm, userId: e.target.value })}
                  className="input-field"
                >
                  <option value="all">All Active Applicants</option>
                  {users.map((u) => (
                    <option key={u._id} value={u._id}>
                      {u.fullName} ({u.email})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  placeholder="Notification Title"
                  value={notifForm.title}
                  onChange={(e) => setNotifForm({ ...notifForm, title: e.target.value })}
                  className="input-field"
                />
                <textarea
                  rows={3}
                  required
                  placeholder="Message body..."
                  value={notifForm.message}
                  onChange={(e) => setNotifForm({ ...notifForm, message: e.target.value })}
                  className="input-field"
                />
                <button type="submit" className="btn-primary w-full text-xs">
                  <Send className="h-3.5 w-3.5" /> Send Notification
                </button>
              </form>

              <div className="lg:col-span-2 card-surface divide-y divide-slate-100">
                {notifications.slice(0, 15).map((n) => (
                  <div key={n._id} className="p-4 text-xs">
                    <div className="flex justify-between">
                      <span className="font-bold text-navy-900">{n.title}</span>
                      <span className="text-slate-400">
                        {n.user?.email} • {n.emailDeliveryStatus}
                      </span>
                    </div>
                    <p className="mt-1 text-slate-600">{n.message}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Comprehensive Application Review & Status Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/60 p-4 overflow-y-auto">
          <div className="card-surface max-w-4xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-6">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs font-bold text-skybrand-700 bg-skybrand-50 px-2.5 py-1 rounded-lg">
                    {selectedApp.referenceNumber}
                  </span>
                  <StatusBadge status={selectedApp.status} />
                  <StatusBadge status={selectedApp.paymentStatus} />
                </div>
                <h3 className="mt-2 text-xl font-extrabold text-navy-900">
                  {selectedApp.country?.name} — {selectedApp.visaCategory} Application Review
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedApp(null)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-navy-900"
                aria-label="Close review modal"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {reviewLoading ? (
              <LoadingSpinner label="Loading applicant details & documents..." />
            ) : (
              <>
                {/* Applicant & Travel Info */}
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-xs">
                  <div className="rounded-2xl bg-slate-50 p-4 space-y-1.5">
                    <p className="font-bold uppercase tracking-wider text-slate-500">
                      Applicant &amp; Passport
                    </p>
                    <p><strong>Name:</strong> {selectedApp.personalInfo?.fullName}</p>
                    <p><strong>Email:</strong> {selectedApp.personalInfo?.email}</p>
                    <p><strong>Phone:</strong> {selectedApp.personalInfo?.phone}</p>
                    <p><strong>Nationality:</strong> {selectedApp.personalInfo?.nationality}</p>
                    <p>
                      <strong>Passport:</strong> {selectedApp.passportDetails?.passportNumberMasked}{' '}
                      ({selectedApp.passportDetails?.issuingCountry})
                    </p>
                  </div>
                  <div className="rounded-2xl bg-slate-50 p-4 space-y-1.5">
                    <p className="font-bold uppercase tracking-wider text-slate-500">
                      Travel Details
                    </p>
                    <p>
                      <strong>Arrival:</strong>{' '}
                      {selectedApp.travelDetails?.intendedArrivalDate
                        ? new Date(selectedApp.travelDetails.intendedArrivalDate).toLocaleDateString()
                        : 'N/A'}
                    </p>
                    <p>
                      <strong>Departure:</strong>{' '}
                      {selectedApp.travelDetails?.intendedDepartureDate
                        ? new Date(selectedApp.travelDetails.intendedDepartureDate).toLocaleDateString()
                        : 'N/A'}
                    </p>
                    <p><strong>Purpose:</strong> {selectedApp.travelDetails?.travelPurpose}</p>
                    <p>
                      <strong>Prior Refusals:</strong>{' '}
                      {selectedApp.travelDetails?.priorRefusalHistory ? 'Yes' : 'No'}
                    </p>
                  </div>
                </div>

                {/* Documents & OCR Review */}
                <div className="space-y-3">
                  <h4 className="text-sm font-bold text-navy-900">
                    Uploaded Documents &amp; AI OCR Findings ({selectedAppDocs.length})
                  </h4>
                  {selectedAppDocs.length === 0 ? (
                    <p className="text-xs text-slate-500 rounded-xl bg-slate-50 p-4">
                      No documents uploaded for this application yet.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {selectedAppDocs.map((doc) => (
                        <div
                          key={doc._id}
                          className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-navy-900">{doc.originalName}</span>
                              <span className="ml-2 capitalize text-slate-500">
                                ({doc.documentType.replace(/_/g, ' ')})
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <StatusBadge status={doc.verificationStatus} />
                              <button
                                type="button"
                                onClick={() => handleOpenSecureDoc(doc._id)}
                                className="btn-secondary py-1 px-2.5 text-[11px]"
                              >
                                <Eye className="h-3 w-3" /> View File
                              </button>
                            </div>
                          </div>
                          {doc.ocrResult?.issues?.length > 0 && (
                            <p className="text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5">
                              OCR Issue: {doc.ocrResult.issues.join(' ')}
                            </p>
                          )}
                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <input
                              type="text"
                              placeholder="Optional coordinator note..."
                              value={docReviewNotes[doc._id] ?? doc.adminReviewNote ?? ''}
                              onChange={(e) =>
                                setDocReviewNotes({ ...docReviewNotes, [doc._id]: e.target.value })
                              }
                              className="input-field flex-1 py-1.5 text-xs"
                            />
                            {['Verified', 'Needs Correction', 'Missing Information'].map((st) => (
                              <button
                                key={st}
                                type="button"
                                onClick={() => handleReviewDocument(doc._id, st)}
                                className="btn-secondary py-1.5 px-2.5 text-[11px]"
                              >
                                Mark {st}
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Timeline Preview */}
                <div className="rounded-2xl border border-slate-200 p-4">
                  <h4 className="text-sm font-bold text-navy-900 mb-3">Current Progress Timeline</h4>
                  <ApplicationTimeline
                    currentStatus={selectedApp.status}
                    history={selectedApp.statusHistory || []}
                  />
                </div>

                {/* Update Status Form */}
                <form
                  onSubmit={handleUpdateStatus}
                  className="rounded-2xl bg-skybrand-50/70 border border-skybrand-200 p-4 space-y-3"
                >
                  <h4 className="text-sm font-bold text-navy-900">Update Application Status</h4>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <div>
                      <label className="block text-xs font-bold text-navy-900 mb-1">New Stage</label>
                      <select
                        value={statusUpdate.status}
                        onChange={(e) =>
                          setStatusUpdate({ ...statusUpdate, status: e.target.value })
                        }
                        className="input-field"
                      >
                        {TRACKING_STAGES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="sm:col-span-2">
                      <label className="block text-xs font-bold text-navy-900 mb-1">
                        Coordinator Comment (Sent to Applicant)
                      </label>
                      <input
                        type="text"
                        value={statusUpdate.comment}
                        onChange={(e) =>
                          setStatusUpdate({ ...statusUpdate, comment: e.target.value })
                        }
                        placeholder="Explain next steps or requested corrections..."
                        className="input-field"
                      />
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedApp(null)}
                      className="btn-secondary text-xs"
                    >
                      Close
                    </button>
                    <button type="submit" className="btn-primary text-xs">
                      Save Status &amp; Notify Applicant
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
