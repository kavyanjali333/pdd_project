import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../services/api';
import { isFirebaseConfigured } from '../config/firebase';
import {
  listenForegroundPushMessages,
  registerWithFirebaseEmail,
  requestWebPushPermissionAndRegister,
  sendFirebasePasswordReset,
  signInWithFirebaseEmail,
  signOutFirebaseClient,
  subscribeFirebaseAuth,
  subscribeUserProfileFirestore,
  updatePreferencesFirestore,
} from '../services/firebaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [foregroundPush, setForegroundPush] = useState(null);

  const firebaseConfigured = isFirebaseConfigured();

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('hfv_token');
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch {
      localStorage.removeItem('hfv_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  // Keep Firebase Auth state synced if Web SDK is configured and local token is missing
  useEffect(() => {
    if (!firebaseConfigured) return undefined;
    const unsubscribe = subscribeFirebaseAuth(async (fbUser) => {
      if (!fbUser) return;
      const existingToken = localStorage.getItem('hfv_token');
      if (!existingToken) {
        try {
          const idToken = await fbUser.getIdToken();
          const { data } = await api.post('/auth/firebase-session', { idToken });
          localStorage.setItem('hfv_token', data.token);
          setUser(data.user);
        } catch {
          // Wait for explicit login if backend exchange fails
        } finally {
          setLoading(false);
        }
      }
    });
    return () => unsubscribe();
  }, [firebaseConfigured]);

  // Real-time Firestore profile sync (preserves role from backend/MongoDB)
  useEffect(() => {
    if (!firebaseConfigured || !user?.firebaseUid) return undefined;
    const unsubscribe = subscribeUserProfileFirestore(user.firebaseUid, (profileDoc) => {
      setUser((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          fullName: profileDoc.fullName || prev.fullName,
          phone: profileDoc.phone ?? prev.phone,
          nationality: profileDoc.nationality ?? prev.nationality,
          address: profileDoc.address ?? prev.address,
          preferences: profileDoc.preferences || prev.preferences,
        };
      });
    });
    return () => unsubscribe();
  }, [firebaseConfigured, user?.firebaseUid]);

  // Foreground FCM push listener & silent token refresh if notification permission already granted
  useEffect(() => {
    if (!firebaseConfigured || !user) return undefined;
    let unsubscribePush = () => {};
    let active = true;

    listenForegroundPushMessages((payload) => {
      if (active) setForegroundPush(payload);
    }).then((unsub) => {
      unsubscribePush = unsub;
    });

    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
      requestWebPushPermissionAndRegister().catch(() => {});
    }

    return () => {
      active = false;
      unsubscribePush();
    };
  }, [firebaseConfigured, user?.id]);

  const login = async (email, password) => {
    if (firebaseConfigured) {
      try {
        const { idToken } = await signInWithFirebaseEmail(email, password);
        const { data } = await api.post('/auth/firebase-session', { idToken });
        localStorage.setItem('hfv_token', data.token);
        setUser(data.user);
        return data.user;
      } catch (fbErr) {
        const code = fbErr?.code || '';
        const shouldTryLegacy =
          code === 'auth/user-not-found' ||
          code === 'auth/invalid-credential' ||
          code === 'auth/wrong-password';
        if (!shouldTryLegacy) throw fbErr;
      }
    }

    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('hfv_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (payload) => {
    if (firebaseConfigured) {
      const { idToken } = await registerWithFirebaseEmail(payload);
      const { data } = await api.post('/auth/firebase-session', {
        idToken,
        fullName: payload.fullName,
        phone: payload.phone,
        nationality: payload.nationality,
      });
      localStorage.setItem('hfv_token', data.token);
      setUser(data.user);
      return data.user;
    }

    const { data } = await api.post('/auth/register', payload);
    localStorage.setItem('hfv_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const resetPassword = async (email) => {
    await sendFirebasePasswordReset(email);
  };

  const enablePushNotifications = async () => {
    return requestWebPushPermissionAndRegister();
  };

  const updatePreferences = async (preferences) => {
    const { data } = await api.put('/notifications/preferences', preferences);
    setUser((prev) => (prev ? { ...prev, preferences: data.preferences } : prev));
    if (firebaseConfigured && user?.firebaseUid) {
      updatePreferencesFirestore(user.firebaseUid, data.preferences).catch(() => {});
    }
    return data.preferences;
  };

  const logout = async () => {
    localStorage.removeItem('hfv_token');
    setUser(null);
    if (firebaseConfigured) {
      try {
        await signOutFirebaseClient();
      } catch {
        // Non-blocking logout cleanup
      }
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        firebaseConfigured,
        foregroundPush,
        clearForegroundPush: () => setForegroundPush(null),
        login,
        register,
        resetPassword,
        enablePushNotifications,
        updatePreferences,
        logout,
        refreshUser: loadUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
