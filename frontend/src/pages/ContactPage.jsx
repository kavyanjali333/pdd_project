import { useState } from 'react';
import { Mail, Phone, MapPin, Send, CheckCircle2, Loader2 } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function ContactPage() {
  useDocumentTitle('Contact Us');
  const { showToast } = useToast();
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [submitting, setSubmitting] = useState(false);
  const [sentInfo, setSentInfo] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const { data } = await api.post('/contact', form);
      setSentInfo(data);
      showToast(data.message, 'success');
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid grid-cols-1 gap-10 lg:grid-cols-5">
        <div className="lg:col-span-2 space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
              Get in Touch
            </span>
            <h1 className="mt-1 text-3xl font-extrabold text-navy-900">Contact Visa Support</h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              Have questions about document pre-checks, country comparison, or your application
              timeline? Send us a message directly.
            </p>
          </div>

          <div className="card-surface p-5 space-y-4 text-sm">
            <div className="flex items-start gap-3">
              <Mail className="h-5 w-5 text-skybrand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-navy-900">Email Support</p>
                <p className="text-slate-600">support@hasslefreevisa.local</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="h-5 w-5 text-skybrand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-navy-900">Coordinator Desk</p>
                <p className="text-slate-600">Mon-Fri, 9:00 AM - 6:00 PM</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-skybrand-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-navy-900">Digital Processing Hub</p>
                <p className="text-slate-600">Global Online Visa Readiness Center</p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-3 card-surface p-6 sm:p-8">
          {sentInfo && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">{sentInfo.message}</p>
                <p className="text-xs text-emerald-700 mt-1">
                  Notification delivery mode: {sentInfo.deliveryMode === 'demo' ? 'Demo Mode (logged locally)' : 'SMTP'}
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1.5">Full Name</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="Jane Doe"
                  className="input-field"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-navy-900 mb-1.5">Email Address</label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="jane@example.com"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1.5">Subject</label>
              <input
                type="text"
                required
                value={form.subject}
                onChange={(e) => setForm({ ...form, subject: e.target.value })}
                placeholder="Document check or destination inquiry"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-navy-900 mb-1.5">Message</label>
              <textarea
                rows={5}
                required
                minLength={10}
                value={form.message}
                onChange={(e) => setForm({ ...form, message: e.target.value })}
                placeholder="Describe your question or destination..."
                className="input-field"
              />
            </div>

            <button type="submit" disabled={submitting} className="btn-primary w-full sm:w-auto">
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
              {submitting ? 'Sending Inquiry...' : 'Send Inquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
