import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import StatusBadge from '../components/StatusBadge';

export default function ProfileScreen() {
  const { user, setUser, logout } = useAuth();
  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    phone: user?.phone || '',
    nationality: user?.nationality || '',
    address: user?.address || '',
  });
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [payments, setPayments] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get('/payments/my')
      .then((res) => setPayments(res.data.payments || []))
      .catch(() => {});
  }, []);

  const saveProfile = async () => {
    setSaving(true);
    try {
      const { data } = await api.put('/auth/profile', form);
      setUser(data.user);
      Alert.alert('Saved', data.message);
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const updatePassword = async () => {
    if (!passwords.currentPassword || passwords.newPassword.length < 8) {
      Alert.alert('Validation', 'Enter current password and new password (min 8 chars).');
      return;
    }
    try {
      const { data } = await api.put('/auth/change-password', passwords);
      Alert.alert('Updated', data.message);
      setPasswords({ currentPassword: '', newPassword: '' });
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.heading}>Profile Information</Text>
        <Text style={styles.email}>{user?.email}</Text>
        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={form.fullName}
          onChangeText={(v) => setForm({ ...form, fullName: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Phone"
          value={form.phone}
          onChangeText={(v) => setForm({ ...form, phone: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Nationality"
          value={form.nationality}
          onChangeText={(v) => setForm({ ...form, nationality: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Address"
          value={form.address}
          onChangeText={(v) => setForm({ ...form, address: v })}
        />
        <TouchableOpacity style={styles.btn} onPress={saveProfile} disabled={saving}>
          {saving ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.btnText}>Save Profile</Text>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Change Password</Text>
        <TextInput
          style={styles.input}
          placeholder="Current Password"
          secureTextEntry
          value={passwords.currentPassword}
          onChangeText={(v) => setPasswords({ ...passwords, currentPassword: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="New Password (min 8 chars)"
          secureTextEntry
          value={passwords.newPassword}
          onChangeText={(v) => setPasswords({ ...passwords, newPassword: v })}
        />
        <TouchableOpacity style={styles.skyBtn} onPress={updatePassword}>
          <Text style={styles.btnText}>Update Password</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>Payment Receipts ({payments.length})</Text>
        {payments.length === 0 ? (
          <Text style={styles.muted}>No payments recorded yet.</Text>
        ) : (
          payments.map((p) => (
            <View key={p._id} style={styles.payRow}>
              <View>
                <Text style={styles.payRef}>{p.receiptNumber}</Text>
                <Text style={styles.muted}>
                  ${p.totalAmountUsd} USD (Govt ${p.estimatedGovernmentFeeUsd} + Service ${p.serviceFeeUsd})
                </Text>
              </View>
              <StatusBadge status={p.status} />
            </View>
          ))
        )}
      </View>

      <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
        <Text style={styles.logoutText}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 16,
    gap: 10,
  },
  heading: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  email: { fontSize: 12, color: COLORS.slate500 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 12,
    backgroundColor: COLORS.slate50,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
    color: COLORS.navy900,
  },
  btn: {
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  skyBtn: {
    backgroundColor: COLORS.sky600,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  btnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  muted: { fontSize: 12, color: COLORS.slate500 },
  payRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate100,
    paddingVertical: 6,
  },
  payRef: { fontSize: 13, fontWeight: '700', color: COLORS.navy900 },
  logoutBtn: {
    borderWidth: 1,
    borderColor: '#FECDD3',
    backgroundColor: COLORS.rose50,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  logoutText: { color: COLORS.rose700, fontSize: 14, fontWeight: '700' },
});
