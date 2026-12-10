import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import ApplicationTimeline from '../components/ApplicationTimeline';
import StatusBadge from '../components/StatusBadge';
import CountryFlag from '../components/CountryFlag';
import Navbar from '../components/Navbar';
import LoginPage from '../pages/LoginPage';
import RegisterPage from '../pages/RegisterPage';
import EligibilityPage from '../pages/EligibilityPage';
import ChatbotPage from '../pages/ChatbotPage';
import { loadRazorpayCheckout } from '../utils/loadRazorpay';
import { isFirebaseConfigured, FIREBASE_WEB_CONFIG } from '../config/firebase';
import { AuthProvider } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';
import api from '../services/api';

vi.mock('../services/api', () => {
  const mockApi = {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    interceptors: {
      request: { use: vi.fn() },
      response: { use: vi.fn() },
    },
  };
  return {
    default: mockApi,
    getApiErrorMessage: (err, fallback = 'Error') => err?.message || fallback,
  };
});

function renderWithProviders(ui, initialRoute = '/') {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <ToastProvider>{ui}</ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

describe('Hassle-Free Visa Frontend UI Suite', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    Element.prototype.scrollIntoView = vi.fn();
    api.get.mockImplementation((url) => {
      if (url.startsWith('/countries')) {
        return Promise.resolve({
          data: {
            countries: [
              { _id: 'c1', name: 'Germany', slug: 'germany', isoCode: 'DE', region: 'Europe' },
              { _id: 'c2', name: 'Japan', slug: 'japan', isoCode: 'JP', region: 'Asia' },
            ],
          },
        });
      }
      if (url === '/health') {
        return Promise.resolve({ data: { integrations: { aiChatbotMode: 'demo_kb' } } });
      }
      return Promise.resolve({ data: { messages: [] } });
    });
  });

  it('renders all 6 application tracking stages and history', () => {
    render(
      <ApplicationTimeline
        currentStatus="Under Verification"
        history={[{ status: 'Submitted', comment: 'Submitted by test user' }]}
      />
    );
    expect(screen.getByText('Draft')).toBeInTheDocument();
    expect(screen.getAllByText('Submitted').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Under Verification')).toBeInTheDocument();
    expect(screen.getByText('Documents Required')).toBeInTheDocument();
    expect(screen.getByText('Processing')).toBeInTheDocument();
    expect(screen.getByText('Completed')).toBeInTheDocument();
    expect(screen.getByText('Submitted by test user')).toBeInTheDocument();
  });

  it('renders status badges and country flags', () => {
    render(
      <MemoryRouter>
        <StatusBadge status="Verified" />
        <CountryFlag isoCode="JP" name="Japan" />
      </MemoryRouter>
    );
    expect(screen.getByText('Verified')).toBeInTheDocument();
    expect(screen.getByAltText('Japan flag')).toBeInTheDocument();
  });

  it('renders Navbar with all public navigation links and auth buttons', async () => {
    renderWithProviders(<Navbar />);
    for (const label of [
      'Home',
      'Countries',
      'Visas',
      'Compare',
      'Eligibility',
      'AI Guide',
      'How It Works',
      'About',
      'FAQs',
      'Contact',
    ]) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
    expect(screen.getByText('Sign In')).toBeInTheDocument();
    expect(screen.getByText('Get Started')).toBeInTheDocument();
  });

  it('LoginPage fills Demo User and Demo Admin credentials on button click', () => {
    renderWithProviders(<LoginPage />);
    fireEvent.click(screen.getByText('Fill Demo User'));
    expect(screen.getByDisplayValue('demo@hasslefreevisa.local')).toBeInTheDocument();

    fireEvent.click(screen.getByText('Fill Demo Admin'));
    expect(screen.getByDisplayValue('admin@hasslefreevisa.local')).toBeInTheDocument();
  });

  it('RegisterPage validates mismatched passwords before calling API', async () => {
    renderWithProviders(<RegisterPage />);
    fireEvent.change(screen.getByPlaceholderText('Aarav Sharma'), {
      target: { value: 'Priya Nair' },
    });
    fireEvent.change(screen.getByPlaceholderText('you@example.com'), {
      target: { value: 'priya@example.com' },
    });
    const pwInputs = screen.getAllByPlaceholderText('••••••••');
    fireEvent.change(pwInputs[0], { target: { value: 'Password123!' } });
    fireEvent.change(pwInputs[1], { target: { value: 'Different123!' } });
    fireEvent.click(screen.getByRole('button', { name: 'Create Account' }));

    await waitFor(() => {
      expect(screen.getByText('Passwords do not match.')).toBeInTheDocument();
    });
    expect(api.post).not.toHaveBeenCalled();
  });

  it('EligibilityPage submits questionnaire and renders score and disclaimer', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        assessment: {
          readinessScore: 88,
          readinessLevel: 'High Readiness',
          destination: 'Germany',
          visaCategory: 'Student',
          breakdown: [{ factor: 'Passport Validity', score: 25, max: 25, note: 'Valid 12+ months.' }],
          missingInformation: [],
          potentialConcerns: [],
          recommendations: ['Bring original offer letter.'],
          disclaimer: 'Not an approval prediction.',
        },
      },
    });

    renderWithProviders(<EligibilityPage />);
    fireEvent.change(screen.getByPlaceholderText('e.g., India, Brazil, Nigeria'), {
      target: { value: 'India' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Calculate Readiness Score/i }));

    await waitFor(() => {
      expect(screen.getByText('High Readiness')).toBeInTheDocument();
      expect(screen.getByText('88')).toBeInTheDocument();
      expect(screen.getByText(/Not an approval prediction\./)).toBeInTheDocument();
    });
  });

  it('ChatbotPage distinguishes Demo Knowledge Base mode and renders assistant reply', async () => {
    api.post.mockResolvedValueOnce({
      data: {
        reply: 'Germany Student visa requires university admission and blocked account.',
        sources: [{ label: 'Germany Official Portal', url: 'https://www.auswaertiges-amt.de' }],
        mode: 'demo_kb',
      },
    });

    renderWithProviders(<ChatbotPage />);
    expect(screen.getByText(/Demo Knowledge Base Mode Active/i)).toBeInTheDocument();

    fireEvent.change(
      screen.getByPlaceholderText('Ask about country requirements, documents, fees, or tracking...'),
      { target: { value: 'Germany Student visa' } }
    );
    fireEvent.click(screen.getByRole('button', { name: /Send/i }));

    await waitFor(() => {
      expect(
        screen.getByText('Germany Student visa requires university admission and blocked account.')
      ).toBeInTheDocument();
      expect(screen.getByText('Germany Official Portal')).toBeInTheDocument();
    });
  });

  it('loadRazorpayCheckout injects checkout script dynamically and resolves true when window.Razorpay loads', async () => {
    const promise = loadRazorpayCheckout();
    const script = document.querySelector('script[data-razorpay-checkout="true"]');
    expect(script).not.toBeNull();
    expect(script.src).toContain('checkout.razorpay.com/v1/checkout.js');
    window.Razorpay = function MockRazorpay() {};
    script.dispatchEvent(new Event('load'));
    await expect(promise).resolves.toBe(true);
    delete window.Razorpay;
  });

  it('Firebase client defaults to haevisa-8de43 and LoginPage exposes Forgot Password reset flow', () => {
    expect(FIREBASE_WEB_CONFIG.projectId).toBe('haevisa-8de43');
    expect(typeof isFirebaseConfigured()).toBe('boolean');

    renderWithProviders(<LoginPage />);
    fireEvent.click(screen.getByRole('button', { name: /Forgot Password\?/i }));
    expect(screen.getByPlaceholderText('Enter registered email')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Send Reset Link/i })).toBeInTheDocument();
  });
});
