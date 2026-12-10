import { useEffect, useState } from 'react';
import { Save, KeyRound, Loader2, BellRing } from 'lucide-react';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export default function ProfilePage() {
  useDocumentTitle('Profile Management');
  const { user, setUser, updatePreferences } = useAuth();
  const { showToast } = useToast();

  const [profile, setProfile] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    nationality: user?.nationality || '',
    dateOfBirth: user?.dateOfBirth ? user.dateOfBirth.slice(0, 10) : '',
    passportNumber: user?.passportNumberMasked || '',
    passportExpiry: user?.passportExpiry ? user.passportExpiry.slice(0, 10) : '',
    address: user?.address || '',
  });
  const [prefs, setPrefs] = useState({
    emailNotifications: user?.preferences?.emailNotifications !== false,
    pushNotifications: user?.preferences?.pushNotifications !== false,
    theme: user?.preferences?.theme || 'light',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [savingPw, setSavingPw] = useState(false);

  useEffect(() => {
    if (!user) return;
    setProfile((prev) => ({
      ...prev,
      fullName: user.fullName || prev.fullName,
      phone: user.phone ?? prev.phone,
      nationality: user.nationality ?? prev.nationality,
      address: user.address ?? prev.address,
    }));
    if (user.preferences) {
      setPrefs({
        emailNotifications: user.preferences.emailNotifications !== false,
        pushNotifications: user.preferences.pushNotifications !== false,
        theme: user.preferences.theme || 'light',
      });
    }
  }, [user]);

  const handleSavePrefs = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      await updatePreferences(prefs);
      showToast('Preferences synced across devices.', 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const { data } = await api.put('/auth/profile', profile);
      setUser(data.user);
      setProfile((p) => ({
        ...p,
        passportNumber: data.user.passportNumberMasked || '',
      }));
      showToast(data.message, 'success');
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setSavingPw(true);
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      showToast(data.message, 'success');
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      showToast(getApiErrorMessage(err), 'error');
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-skybrand-600">
          Account Settings
        </span>
        <h1 className="mt-1 text-3xl font-extrabold text-navy-900">Profile Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Keep your personal and passport profile up to date to speed up future visa applications.
        </p>
      </div>

      <form onSubmit={handleSaveProfile} className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Personal &amp; Passport Summary</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Full Name</label>
            <input
              type="text"
              required
              value={profile.fullName}
              onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Email (Read-only)</label>
            <input type="email" disabled value={user?.email || ''} className="input-field bg-slate-100" />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Phone</label>
            <input
              type="text"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Nationality</label>
            <input
              type="text"
              value={profile.nationality}
              onChange={(e) => setProfile({ ...profile, nationality: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Date of Birth</label>
            <input
              type="date"
              value={profile.dateOfBirth}
              onChange={(e) => setProfile({ ...profile, dateOfBirth: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">
              Passport Number (Encrypted at Rest)
            </label>
            <input
              type="text"
              value={profile.passportNumber}
              onChange={(e) => setProfile({ ...profile, passportNumber: e.target.value })}
              placeholder="Enter new passport number to update"
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Passport Expiry</label>
            <input
              type="date"
              value={profile.passportExpiry}
              onChange={(e) => setProfile({ ...profile, passportExpiry: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Address</label>
            <input
              type="text"
              value={profile.address}
              onChange={(e) => setProfile({ ...profile, address: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
        <button type="submit" disabled={savingProfile} className="btn-primary text-xs">
          {savingProfile ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          Save Profile Changes
        </button>
      </form>

      <form onSubmit={handleChangePassword} className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Change Password</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">Current Password</label>
            <input
              type="password"
              required
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">
              New Password (min 8 chars)
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              className="input-field"
            />
          </div>
        </div>
        <button type="submit" disabled={savingPw} className="btn-secondary text-xs">
          {savingPw ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
          Update Password
        </button>
      </form>

      <form onSubmit={handleSavePrefs} className="card-surface p-6 space-y-4">
        <h2 className="text-lg font-bold text-navy-900">Notification &amp; Sync Preferences</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={prefs.emailNotifications}
              onChange={(e) => setPrefs({ ...prefs, emailNotifications: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-skybrand-600"
            />
            Email Notifications
          </label>
          <label className="flex items-center gap-2.5 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={prefs.pushNotifications}
              onChange={(e) => setPrefs({ ...prefs, pushNotifications: e.target.checked })}
              className="h-4 w-4 rounded border-slate-300 text-skybrand-600"
            />
            Push Notifications (FCM)
          </label>
          <div>
            <label className="block text-xs font-bold text-navy-900 mb-1">App Theme</label>
            <select
              value={prefs.theme}
              onChange={(e) => setPrefs({ ...prefs, theme: e.target.value })}
              className="input-field"
            >
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </div>
        </div>
        <button type="submit" disabled={savingPrefs} className="btn-secondary text-xs">
          {savingPrefs ? <Loader2 className="h-4 w-4 animate-spin" /> : <BellRing className="h-4 w-4" />}
          Save Sync Preferences
        </button>
      </form>
    </div>
  );
}
