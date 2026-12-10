import React, { useCallback, useState } from 'react';
import {
  Alert,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api, { getApiErrorMessage } from '../services/api';
import { COLORS } from '../theme/colors';
import StatusBadge from '../components/StatusBadge';
import { TRACKING_STAGES } from '../components/ApplicationTimeline';
import { LoadingView } from '../components/StateViews';

export default function AdminScreen() {
  const [tab, setTab] = useState('analytics');
  const [analytics, setAnalytics] = useState(null);
  const [applications, setApplications] = useState([]);
  const [users, setUsers] = useState([]);
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedApp, setSelectedApp] = useState(null);
  const [nextStatus, setNextStatus] = useState('Under Verification');
  const [comment, setComment] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [aRes, appsRes, uRes, cRes] = await Promise.all([
        api.get('/admin/analytics'),
        api.get('/admin/applications'),
        api.get('/admin/users'),
        api.get('/admin/countries'),
      ]);
      setAnalytics(aRes.data);
      setApplications(appsRes.data.applications || []);
      setUsers(uRes.data.users || []);
      setCountries(cRes.data.countries || []);
    } catch (err) {
      Alert.alert('Admin Error', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadData();
    }, [loadData])
  );

  const updateAppStatus = async () => {
    if (!selectedApp) return;
    try {
      const { data } = await api.patch(`/admin/applications/${selectedApp._id}/status`, {
        status: nextStatus,
        comment,
      });
      Alert.alert('Updated', data.message);
      setSelectedApp(null);
      setComment('');
      await loadData();
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    }
  };

  const toggleUserActive = async (u) => {
    try {
      await api.patch(`/admin/users/${u._id}`, { isActive: !u.isActive });
      await loadData();
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    }
  };

  if (loading) return <LoadingView label="Loading admin console..." />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.tabs}>
        {[
          { id: 'analytics', label: 'Overview' },
          { id: 'applications', label: 'Applications' },
          { id: 'users', label: 'Users' },
          { id: 'countries', label: 'Countries' },
        ].map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, tab === t.id && styles.tabActive]}
            onPress={() => setTab(t.id)}
          >
            <Text style={[styles.tabText, tab === t.id && { color: COLORS.white }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'analytics' && analytics && (
        <View style={styles.kpiGrid}>
          {[
            { label: 'Users', val: analytics.kpis.totalUsers },
            { label: 'Applications', val: analytics.kpis.totalApplications },
            { label: 'Pending', val: analytics.kpis.pendingApplications },
            { label: 'Completed', val: analytics.kpis.completedApplications },
            { label: 'Countries', val: analytics.kpis.totalCountries },
            { label: 'Revenue (Test)', val: `$${analytics.kpis.totalRevenueUsd}` },
          ].map((k) => (
            <View key={k.label} style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>{k.label}</Text>
              <Text style={styles.kpiVal}>{k.val}</Text>
            </View>
          ))}
        </View>
      )}

      {tab === 'applications' && (
        <View style={{ gap: 10 }}>
          {applications.map((app) => (
            <View key={app._id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={styles.bold}>{app.referenceNumber}</Text>
                <StatusBadge status={app.status} />
              </View>
              <Text style={styles.sub}>
                {app.personalInfo?.fullName} • {app.country?.name} ({app.visaCategory})
              </Text>
              <TouchableOpacity
                style={styles.skyBtn}
                onPress={() => {
                  setSelectedApp(app);
                  setNextStatus(app.status);
                  setComment('');
                }}
              >
                <Text style={styles.btnText}>Update Status</Text>
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {tab === 'users' && (
        <View style={{ gap: 10 }}>
          {users.map((u) => (
            <View key={u._id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.bold}>{u.fullName}</Text>
                  <Text style={styles.sub}>
                    {u.email} • {u.role.toUpperCase()}
                  </Text>
                </View>
                <TouchableOpacity style={styles.outlineBtn} onPress={() => toggleUserActive(u)}>
                  <Text style={styles.outlineText}>{u.isActive ? 'Disable' : 'Enable'}</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>
      )}

      {tab === 'countries' && (
        <View style={{ gap: 10 }}>
          {countries.map((c) => (
            <View key={c._id} style={styles.card}>
              <Text style={styles.bold}>
                {c.name} ({c.isoCode})
              </Text>
              <Text style={styles.sub}>
                {c.region} • Est. from ${c.startingFeeUsd} USD
              </Text>
            </View>
          ))}
        </View>
      )}

      {/* Status Update Modal */}
      <Modal visible={Boolean(selectedApp)} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.bold}>Update Status — {selectedApp?.referenceNumber}</Text>
            <View style={styles.stageChips}>
              {TRACKING_STAGES.map((st) => (
                <TouchableOpacity
                  key={st}
                  style={[styles.stageChip, nextStatus === st && styles.stageChipActive]}
                  onPress={() => setNextStatus(st)}
                >
                  <Text style={[styles.stageText, nextStatus === st && { color: COLORS.white }]}>
                    {st}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={styles.input}
              placeholder="Coordinator comment (sent to applicant)..."
              value={comment}
              onChangeText={setComment}
            />
            <View style={styles.modalBtns}>
              <TouchableOpacity style={styles.outlineBtn} onPress={() => setSelectedApp(null)}>
                <Text style={styles.outlineText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.primaryBtn} onPress={updateAppStatus}>
                <Text style={styles.btnText}>Save & Notify</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  tabs: { flexDirection: 'row', gap: 6 },
  tab: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 10,
    paddingVertical: 9,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  tabText: { fontSize: 11, fontWeight: '700', color: COLORS.slate700 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  kpiCard: {
    width: '48.7%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
  },
  kpiLabel: { fontSize: 11, fontWeight: '700', color: COLORS.slate500 },
  kpiVal: { fontSize: 22, fontWeight: '800', color: COLORS.navy900, marginTop: 4 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
    gap: 8,
  },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bold: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  sub: { fontSize: 12, color: COLORS.slate500 },
  skyBtn: { backgroundColor: COLORS.sky600, borderRadius: 10, paddingVertical: 9, alignItems: 'center' },
  primaryBtn: { flex: 1, backgroundColor: COLORS.navy900, borderRadius: 10, paddingVertical: 11, alignItems: 'center' },
  btnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  outlineBtn: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 9,
    alignItems: 'center',
  },
  outlineText: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(10, 25, 47, 0.6)',
    justifyContent: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    padding: 18,
    gap: 12,
  },
  stageChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  stageChip: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  stageChipActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  stageText: { fontSize: 11, fontWeight: '700', color: COLORS.slate700 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 10,
    backgroundColor: COLORS.slate50,
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontSize: 13,
  },
  modalBtns: { flexDirection: 'row', gap: 10 },
});
