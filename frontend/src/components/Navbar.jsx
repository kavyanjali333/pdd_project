import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  PlaneTakeoff,
  Menu,
  X,
  Bell,
  LayoutDashboard,
  Shield,
  LogOut,
  UserCircle2,
  ChevronDown,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { subscribeNotificationsFirestore } from '../services/firebaseClient';
import api from '../services/api';

const NAV_LINKS = [
  { to: '/', label: 'Home' },
  { to: '/countries', label: 'Countries' },
  { to: '/visa-categories', label: 'Visas' },
  { to: '/compare', label: 'Compare' },
  { to: '/eligibility', label: 'Eligibility' },
  { to: '/assistant', label: 'AI Guide' },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/about', label: 'About' },
  { to: '/faqs', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, firebaseConfigured, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    let active = true;
    if (!isAuthenticated) {
      setUnreadCount(0);
      return undefined;
    }
    api
      .get('/notifications/my')
      .then((res) => {
        if (active) setUnreadCount(res.data.unreadCount || 0);
      })
      .catch(() => {});

    let unsubFirestore = () => {};
    if (firebaseConfigured && user?.firebaseUid) {
      unsubFirestore = subscribeNotificationsFirestore(user.firebaseUid, (items) => {
        if (active && items.length > 0) {
          setUnreadCount(items.filter((n) => !n.isRead).length);
        }
      });
    }

    return () => {
      active = false;
      unsubFirestore();
    };
  }, [isAuthenticated, firebaseConfigured, user?.firebaseUid, location.pathname]);

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-white shadow-sm">
            <PlaneTakeoff className="h-5 w-5 text-skybrand-400" />
          </div>
          <div className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight text-navy-900">
              Hassle-Free Visa
            </span>
            <span className="block text-[11px] font-semibold uppercase tracking-wider text-skybrand-600">
              AI Visa Assistance
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden xl:flex items-center gap-0.5">
          {NAV_LINKS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `whitespace-nowrap rounded-lg px-2.5 py-2 text-[13px] font-medium transition ${
                  isActive
                    ? 'bg-skybrand-50 text-skybrand-700 font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-navy-900'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="hidden xl:flex items-center gap-3">
          {isAuthenticated ? (
            <>
              <Link
                to="/notifications"
                className="relative rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-skybrand-50 hover:text-navy-900"
                aria-label="Notifications"
              >
                <Bell className="h-5 w-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-skybrand-600 px-1 text-[10px] font-bold text-white">
                    {unreadCount}
                  </span>
                )}
              </Link>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-50"
                >
                  <UserCircle2 className="h-5 w-5 text-skybrand-600" />
                  <span className="max-w-[130px] truncate">{user?.fullName?.split(' ')[0]}</span>
                  <ChevronDown className="h-4 w-4 text-slate-400" />
                </button>

                {menuOpen && (
                  <div
                    onMouseLeave={() => setMenuOpen(false)}
                    className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-2 shadow-elevated"
                  >
                    <Link
                      to="/dashboard"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-900 hover:bg-skybrand-50"
                    >
                      <LayoutDashboard className="h-4 w-4 text-skybrand-600" />
                      User Dashboard
                    </Link>
                    {isAdmin && (
                      <Link
                        to="/admin"
                        onClick={() => setMenuOpen(false)}
                        className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-900 hover:bg-skybrand-50"
                      >
                        <Shield className="h-4 w-4 text-indigo-600" />
                        Admin Dashboard
                      </Link>
                    )}
                    <Link
                      to="/apply"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-900 hover:bg-skybrand-50"
                    >
                      New Visa Application
                    </Link>
                    <Link
                      to="/documents"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-900 hover:bg-skybrand-50"
                    >
                      AI Document Check
                    </Link>
                    <Link
                      to="/assistant"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-900 hover:bg-skybrand-50"
                    >
                      AI Visa Guide
                    </Link>
                    <Link
                      to="/payments"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-900 hover:bg-skybrand-50"
                    >
                      Payments &amp; Receipts
                    </Link>
                    <Link
                      to="/profile"
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-navy-900 hover:bg-skybrand-50"
                    >
                      Profile Settings
                    </Link>
                    <hr className="my-1.5 border-slate-100" />
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="h-4 w-4" />
                      Sign Out
                    </button>
                  </div>
                )}
              </div>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-secondary py-2 px-4">
                Sign In
              </Link>
              <Link to="/register" className="btn-primary py-2 px-4">
                Get Started
              </Link>
            </>
          )}
        </div>

        {/* Mobile/Tablet menu button */}
        <button
          type="button"
          className="xl:hidden rounded-xl border border-slate-200 p-2 text-navy-900"
          onClick={() => setMobileOpen((p) => !p)}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile/Tablet Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 xl:hidden">
          <div className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `rounded-xl px-3 py-2.5 text-sm font-medium ${
                    isActive ? 'bg-skybrand-50 text-skybrand-700 font-semibold' : 'text-slate-700'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className="mt-4 border-t border-slate-100 pt-4 flex flex-col gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  Dashboard
                </Link>
                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="btn-sky w-full"
                  >
                    Admin Dashboard
                  </Link>
                )}
                <button type="button" onClick={handleLogout} className="btn-secondary w-full text-rose-600">
                  Sign Out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" onClick={() => setMobileOpen(false)} className="btn-secondary w-full">
                  Sign In
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)} className="btn-primary w-full">
                  Create Free Account
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
