import { Suspense, lazy, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ToastProvider, useToast } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatbotWidget from './components/ChatbotWidget';
import ProtectedRoute from './components/ProtectedRoute';
import LoadingSpinner from './components/LoadingSpinner';

import HomePage from './pages/HomePage';
import AboutPage from './pages/AboutPage';
import CountriesPage from './pages/CountriesPage';
import VisaCategoriesPage from './pages/VisaCategoriesPage';
import HowItWorksPage from './pages/HowItWorksPage';
import ContactPage from './pages/ContactPage';
import FaqsPage from './pages/FaqsPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';

const VisaDetailsPage = lazy(() => import('./pages/VisaDetailsPage'));
const ComparePage = lazy(() => import('./pages/ComparePage'));
const EligibilityPage = lazy(() => import('./pages/EligibilityPage'));
const ChatbotPage = lazy(() => import('./pages/ChatbotPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ApplyPage = lazy(() => import('./pages/ApplyPage'));
const ApplicationDetailPage = lazy(() => import('./pages/ApplicationDetailPage'));
const DocumentsPage = lazy(() => import('./pages/DocumentsPage'));
const PaymentsPage = lazy(() => import('./pages/PaymentsPage'));
const NotificationsPage = lazy(() => import('./pages/NotificationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));

function PushAlertBridge() {
  const { foregroundPush, clearForegroundPush } = useAuth();
  const { showToast } = useToast();

  useEffect(() => {
    if (!foregroundPush) return;
    const title = foregroundPush?.notification?.title || 'Visa Update';
    const body = foregroundPush?.notification?.body || '';
    showToast(body ? `${title}: ${body}` : title, 'info', 6000);
    clearForegroundPush();
  }, [foregroundPush, clearForegroundPush, showToast]);

  return null;
}

export default function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <AuthProvider>
        <ToastProvider>
          <PushAlertBridge />
          <div className="flex min-h-screen flex-col bg-slate-50">
            <Navbar />
            <main className="flex-1">
              <Suspense fallback={<LoadingSpinner fullScreen label="Loading page..." />}>
                <Routes>
                  {/* Public Routes */}
                  <Route path="/" element={<HomePage />} />
                  <Route path="/about" element={<AboutPage />} />
                  <Route path="/countries" element={<CountriesPage />} />
                  <Route path="/countries/:slug" element={<VisaDetailsPage />} />
                  <Route path="/visa-details/:slug" element={<VisaDetailsPage />} />
                  <Route path="/visa-categories" element={<VisaCategoriesPage />} />
                  <Route path="/how-it-works" element={<HowItWorksPage />} />
                  <Route path="/contact" element={<ContactPage />} />
                  <Route path="/faqs" element={<FaqsPage />} />
                  <Route path="/register" element={<RegisterPage />} />
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/compare" element={<ComparePage />} />
                  <Route path="/eligibility" element={<EligibilityPage />} />
                  <Route path="/assistant" element={<ChatbotPage />} />

                  {/* Protected User Routes */}
                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/apply"
                    element={
                      <ProtectedRoute>
                        <ApplyPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/apply/:id"
                    element={
                      <ProtectedRoute>
                        <ApplyPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/applications/:id"
                    element={
                      <ProtectedRoute>
                        <ApplicationDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/documents"
                    element={
                      <ProtectedRoute>
                        <DocumentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/payments"
                    element={
                      <ProtectedRoute>
                        <PaymentsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/notifications"
                    element={
                      <ProtectedRoute>
                        <NotificationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />

                  {/* Admin Route */}
                  <Route
                    path="/admin"
                    element={
                      <ProtectedRoute adminOnly>
                        <AdminDashboardPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </main>
            <Footer />
            <ChatbotWidget />
          </div>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
