import { useState, useEffect } from 'react';
import { Bell, BellRing, CheckCheck } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { subscribeNotificationsFirestore } from '../services/firebaseClient';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import LoadingSpinner from '../components/LoadingSpinner';
import EmptyState from '../components/EmptyState';

export default function NotificationsPage() {
  useDocumentTitle('Notifications');
  const { user, firebaseConfigured, enablePushNotifications } = useAuth();
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pushStatus, setPushStatus] = useState(
    typeof window !== 'undefined' && 'Notification' in window ? Notification.permission : 'default'
  );

  const loadNotifications = async () => {
    try {
      const { data } = await api.get('/notifications/my');
      setNotifications(data.notifications || []);
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  useEffect(() => {
    if (!firebaseConfigured || !user?.firebaseUid) return undefined;
    return subscribeNotificationsFirestore(user.firebaseUid, (liveItems) => {
      if (liveItems.length > 0) {
        setNotifications(liveItems);
        setLoading(false);
      }
    });
  }, [firebaseConfigured, user?.firebaseUid]);

  const handleEnablePush = async () => {
    try {
      const result = await enablePushNotifications();
      if (result.status === 'registered') {
        setPushStatus('granted');
        showToast('Browser push notifications enabled!', 'success');
      } else if (result.status === 'denied') {
        setPushStatus('denied');
        showToast('Notification permission was blocked in browser settings.', 'error');
      } else {
        showToast(
          'Push notifications require Firebase Web config & VAPID key in frontend/.env.',
          'info'
        );
      }
    } catch (err) {
      showToast(getApiErrorMessage(err, 'Could not enable push notifications.'), 'error');
    }
  };

  const markRead = async (id) => {
    try {
      await api.patch(`/notifications/${id}/read`);
      setNotifications((prev) => prev.map((n) => (n._id === id ? { ...n, isRead: true } : n)));
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      showToast('All notifications marked as read.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
            Activity Feed
          </span>
          <h1 className="mt-1 text-3xl font-extrabold text-navy-900">Notifications</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {firebaseConfigured && pushStatus !== 'granted' && (
            <button type="button" onClick={handleEnablePush} className="btn-sky text-xs">
              <BellRing className="h-4 w-4" /> Enable Push Alerts
            </button>
          )}
          {notifications.some((n) => !n.isRead) && (
            <button type="button" onClick={markAllRead} className="btn-secondary text-xs">
              <CheckCheck className="h-4 w-4" /> Mark All Read
            </button>
          )}
        </div>
      </div>

      {loading ? (
        <LoadingSpinner label="Loading notifications..." />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="You will receive updates here when your application status changes or OCR checks complete."
        />
      ) : (
        <div className="card-surface divide-y divide-slate-100">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`flex items-start justify-between gap-4 p-5 ${
                n.isRead ? '' : 'bg-skybrand-50/50'
              }`}
            >
              <div>
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold uppercase text-slate-600">
                    {n.type}
                  </span>
                  <h2 className="text-sm font-bold text-navy-900">{n.title}</h2>
                </div>
                <p className="mt-1 text-sm text-slate-600">{n.message}</p>
                <p className="mt-1.5 text-xs text-slate-400">
                  {new Date(n.createdAt).toLocaleString()}
                </p>
              </div>
              {!n.isRead && (
                <button
                  type="button"
                  onClick={() => markRead(n._id)}
                  className="shrink-0 text-xs font-bold text-skybrand-700 hover:underline"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
