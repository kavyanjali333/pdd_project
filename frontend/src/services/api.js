import axios from 'axios';

function resolveApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';
  if (
    import.meta.env.DEV &&
    typeof window !== 'undefined' &&
    /^http:\/\/localhost(:\d+)?/i.test(configured) &&
    window.location.hostname &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return configured.replace('localhost', window.location.hostname);
  }
  return configured;
}

const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('hfv_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      const url = error.config?.url || '';
      if (!url.includes('/auth/login') && !url.includes('/auth/register')) {
        localStorage.removeItem('hfv_token');
      }
    }
    return Promise.reject(error);
  }
);

const FIREBASE_ERROR_MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists. Please sign in instead.',
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/wrong-password': 'Invalid email or password.',
  'auth/user-not-found': 'No account found with this email. Please register first.',
  'auth/weak-password': 'Password must be at least 6 characters long.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/too-many-requests': 'Too many attempts. Please wait a few minutes and try again.',
  'auth/user-disabled': 'This account has been disabled by an administrator.',
  'auth/network-request-failed': 'Network error connecting to Firebase. Check your internet connection.',
};

export function getApiErrorMessage(err, fallback = 'Something went wrong. Please try again.') {
  if (err?.code && FIREBASE_ERROR_MESSAGES[err.code]) {
    return FIREBASE_ERROR_MESSAGES[err.code];
  }
  const apiMessage = err?.response?.data?.message;
  if (apiMessage) return apiMessage;

  const rawMsg = err?.message || '';
  const codeMatch = rawMsg.match(/\((auth\/[a-z0-9-]+)\)/i);
  if (codeMatch && FIREBASE_ERROR_MESSAGES[codeMatch[1]]) {
    return FIREBASE_ERROR_MESSAGES[codeMatch[1]];
  }
  return rawMsg || fallback;
}

export default api;
