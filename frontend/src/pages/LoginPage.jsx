import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogIn, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getApiErrorMessage } from '../services/api';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function LoginPage() {
  useDocumentTitle('Sign In');
  const { login, resetPassword, firebaseConfigured } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [sendingReset, setSendingReset] = useState(false);

  const from = location.state?.from?.pathname;

  const handlePasswordReset = async (e) => {
    e.preventDefault();
    if (!resetEmail.trim()) {
      showToast('Enter your account email address first.', 'error');
      return;
    }
    setSendingReset(true);
    try {
      await resetPassword(resetEmail.trim());
      showToast('Password reset email sent. Check your inbox.', 'success');
      setShowResetForm(false);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSendingReset(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const user = await login(email, password);
      showToast(`Welcome back, ${user.fullName}!`, 'success');
      if (from) {
        navigate(from, { replace: true });
      } else {
        navigate(user.role === 'admin' ? '/admin' : '/dashboard', { replace: true });
      }
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:px-6">
      <div className="card-surface p-6 sm:p-8">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-navy-900 text-skybrand-400">
            <LogIn className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-extrabold text-navy-900">Sign In to Your Account</h1>
          <p className="mt-1 text-sm text-slate-500">
            Access your visa dashboard, OCR reports, and tracking updates.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full py-3">
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>

          <div className="flex items-center justify-between text-xs pt-1">
            <button
              type="button"
              onClick={() => {
                setResetEmail(email);
                setShowResetForm((prev) => !prev);
              }}
              className="font-semibold text-skybrand-700 hover:underline"
            >
              {showResetForm ? 'Hide Password Reset' : 'Forgot Password?'}
            </button>
            <span className="text-slate-400">
              {firebaseConfigured ? 'Firebase Auth Active' : 'Local JWT Auth'}
            </span>
          </div>
        </form>

        {showResetForm && (
          <form
            onSubmit={handlePasswordReset}
            className="mt-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
          >
            <p className="text-xs font-bold text-navy-900">Reset Password via Email</p>
            <input
              type="email"
              required
              value={resetEmail}
              onChange={(e) => setResetEmail(e.target.value)}
              placeholder="Enter registered email"
              className="input-field"
            />
            <button type="submit" disabled={sendingReset} className="btn-secondary w-full py-2 text-xs">
              {sendingReset ? 'Sending...' : 'Send Reset Link'}
            </button>
          </form>
        )}

        {/* Demo Evaluation Helper - stripped from production builds unless explicitly enabled */}
        {(import.meta.env.DEV || import.meta.env.VITE_ENABLE_DEMO_LOGIN === 'true') && (
          <div className="mt-6 rounded-2xl border border-skybrand-200 bg-skybrand-50/70 p-4 text-xs">
            <p className="font-bold text-navy-900">Seeded Demo Accounts (Development):</p>
            <div className="mt-2.5 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setEmail('demo@hasslefreevisa.local');
                  setPassword('DemoUser@123');
                }}
                className="btn-secondary py-1.5 px-2.5 text-xs"
              >
                Fill Demo User
              </button>
              <button
                type="button"
                onClick={() => {
                  setEmail('admin@hasslefreevisa.local');
                  setPassword('AdminVisa@123');
                }}
                className="btn-secondary py-1.5 px-2.5 text-xs"
              >
                Fill Demo Admin
              </button>
            </div>
          </div>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          New to Hassle-Free Visa?{' '}
          <Link to="/register" className="font-bold text-skybrand-700 hover:underline">
            Create an Account
          </Link>
        </p>
      </div>
    </div>
  );
}
