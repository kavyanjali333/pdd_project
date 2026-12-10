import React, { useCallback, useState } from 'react';
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import StatusBadge from '../components/StatusBadge';
import CountryFlagBadge from '../components/CountryFlagBadge';
import { TRACKING_STAGES } from '../components/ApplicationTimeline';
import { EmptyState, LoadingView } from '../components/StateViews';

export default function DashboardScreen({ navigation }) {
  const { user, isAdmin, logout } = useAuth();
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const fetchSummary = useCallback(async () => {
    try {
      setError('');
      const { data } = await api.get('/applications/dashboard-summary');
      setSummary(data);
    } catch (err) {
      setError(getApiErrorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchSummary();
    }, [fetchSummary])
  );

  if (loading) return <LoadingView label="Loading your dashboard..." />;

  const stats = summary?.stats || {};
  const recentApps = summary?.recentApplications || [];
  const recentDocs = summary?.recentDocuments || [];
  const recentNotifs = summary?.recentNotifications || [];

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            fetchSummary();
          }}
        />
      }
    >
      {/* Profile Banner */}
      <View style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={{ flex: 1 }}>
            <Text style={styles.roleTag}>
              {isAdmin ? 'Administrator & Applicant' : 'Applicant Workspace'}
            </Text>
            <Text style={styles.welcome}>Welcome, {user?.fullName}</Text>
            <Text style={styles.subInfo}>
              {user?.email}
              {user?.nationality ? ` • ${user.nationality}` : ''}
            </Text>
          </View>
          <TouchableOpacity style={styles.logoutBtn} onPress={logout}>
            <Ionicons name="log-out-outline" size={18} color={COLORS.white} />
          </TouchableOpacity>
        </View>

        <View style={styles.heroActions}>
          <TouchableOpacity style={styles.skyBtn} onPress={() => navigation.navigate('Apply')}>
            <Ionicons name="add-circle-outline" size={16} color={COLORS.white} />
            <Text style={styles.btnText}>New Application</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.outlineBtn}
            onPress={() => navigation.navigate('Documents')}
          >
            <Ionicons name="scan-outline" size={16} color={COLORS.white} />
            <Text style={styles.btnText}>Verify Docs</Text>
          </TouchableOpacity>
        </View>

        {isAdmin && (
          <TouchableOpacity
            style={styles.adminBar}
            onPress={() => navigation.navigate('Admin')}
          >
            <Ionicons name="shield-checkmark" size={16} color={COLORS.navy900} />
            <Text style={styles.adminBarText}>Open Admin Operations Console &rarr;</Text>
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <View style={styles.errBox}>
          <Text style={styles.errText}>{error}</Text>
        </View>
      ) : null}

      {/* KPIs */}
      <View style={styles.kpiGrid}>
        {[
          { label: 'Total Apps', val: stats.totalApplications ?? 0 },
          { label: 'Pending', val: stats.pendingApplications ?? 0 },
          { label: 'Completed', val: stats.completedApplications ?? 0 },
          { label: 'Alerts', val: stats.unreadNotifications ?? 0 },
        ].map((k) => (
          <View key={k.label} style={styles.kpiCard}>
            <Text style={styles.kpiLabel}>{k.label}</Text>
            <Text style={styles.kpiVal}>{k.val}</Text>
          </View>
        ))}
      </View>

      {/* Recent Applications + Inline Tracking Progress */}
      <Text style={styles.sectionTitle}>Applications & Tracking</Text>
      {recentApps.length === 0 ? (
        <EmptyState
          icon="document-text-outline"
          title="No applications yet"
          description="Create a visa application to save drafts, scan documents with OCR, and track progress."
          actionLabel="Start Application"
          onAction={() => navigation.navigate('Apply')}
        />
      ) : (
        <View style={{ gap: 10 }}>
          {recentApps.map((app, index) => {
            const stageIdx = Math.max(0, TRACKING_STAGES.indexOf(app.status));
            const pct = Math.round(((stageIdx + 1) / TRACKING_STAGES.length) * 100);
            return (
              <TouchableOpacity
                key={app._id}
                style={styles.card}
                onPress={() => navigation.navigate('ApplicationDetail', { id: app._id })}
              >
                <View style={styles.appRow}>
                  <CountryFlagBadge isoCode={app.country?.isoCode || 'US'} size={40} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.appTitle}>
                      {app.country?.name} — {app.visaCategory}
                    </Text>
                    <Text style={styles.appRef}>{app.referenceNumber}</Text>
                  </View>
                  <StatusBadge status={app.status} />
                </View>
                {index === 0 && (
                  <View style={styles.progressWrap}>
                    <View style={styles.progressHead}>
                      <Text style={styles.progressText}>Stage {stageIdx + 1}/6</Text>
                      <Text style={styles.progressText}>{pct}%</Text>
                    </View>
                    <View style={styles.progressTrack}>
                      <View style={[styles.progressFill, { width: `${pct}%` }]} />
                    </View>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      {/* Document OCR Results */}
      <View style={styles.sectionRow}>
        <Text style={styles.sectionTitle}>AI Document Checks</Text>
        <TouchableOpacity onPress={() => navigation.navigate('Documents')}>
          <Text style={styles.link}>Upload &rarr;</Text>
        </TouchableOpacity>
      </View>
      {recentDocs.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>No documents scanned yet.</Text>
        </View>
      ) : (
        <View style={styles.card}>
          {recentDocs.slice(0, 4).map((d) => (
            <View key={d._id} style={styles.docRow}>
              <View style={{ flex: 1 }}>
                <Text style={styles.docName} numberOfLines={1}>{d.originalName}</Text>
                <Text style={styles.docMeta}>
                  {d.documentType.replace(/_/g, ' ')} • {d.ocrResult?.ocrMode || 'OCR'}
                </Text>
              </View>
              <StatusBadge status={d.verificationStatus} />
            </View>
          ))}
        </View>
      )}

      {/* Notifications */}
      <Text style={styles.sectionTitle}>Recent Notifications</Text>
      {recentNotifs.length === 0 ? (
        <View style={styles.card}>
          <Text style={styles.muted}>No notifications yet.</Text>
        </View>
      ) : (
        <View style={styles.card}>
          {recentNotifs.slice(0, 4).map((n) => (
            <View key={n._id} style={styles.notifItem}>
              <Text style={styles.notifTitle}>{n.title}</Text>
              <Text style={styles.notifBody} numberOfLines={2}>{n.message}</Text>
            </View>
          ))}
        </View>
      )}

      <TouchableOpacity
        style={styles.profileBar}
        onPress={() => navigation.navigate('Profile')}
      >
        <Ionicons name="person-circle-outline" size={20} color={COLORS.navy900} />
        <Text style={styles.profileBarText}>Profile, Password & Payment History</Text>
        <Ionicons name="chevron-forward" size={18} color={COLORS.slate400} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  hero: { backgroundColor: COLORS.navy900, borderRadius: 20, padding: 18, gap: 12 },
  heroTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },
  roleTag: { fontSize: 11, fontWeight: '800', color: COLORS.sky400, textTransform: 'uppercase' },
  welcome: { fontSize: 20, fontWeight: '800', color: COLORS.white, marginTop: 2 },
  subInfo: { fontSize: 12, color: '#CBD5E1', marginTop: 2 },
  logoutBtn: { backgroundColor: COLORS.navy800, padding: 9, borderRadius: 10 },
  heroActions: { flexDirection: 'row', gap: 10 },
  skyBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.sky600,
    borderRadius: 12,
    paddingVertical: 10,
  },
  outlineBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.navy800,
    borderRadius: 12,
    paddingVertical: 10,
  },
  btnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  adminBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.sky200,
    borderRadius: 12,
    paddingVertical: 9,
  },
  adminBarText: { color: COLORS.navy900, fontSize: 12, fontWeight: '800' },
  errBox: { backgroundColor: COLORS.rose50, padding: 12, borderRadius: 12 },
  errText: { color: COLORS.rose700, fontSize: 12 },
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
  kpiVal: { fontSize: 24, fontWeight: '800', color: COLORS.navy900, marginTop: 4 },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  link: { fontSize: 12, fontWeight: '700', color: COLORS.sky600 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
    gap: 10,
  },
  appRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  appTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  appRef: { fontSize: 11, color: COLORS.slate500, marginTop: 2 },
  progressWrap: { borderTopWidth: 1, borderTopColor: COLORS.slate100, paddingTop: 8 },
  progressHead: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  progressText: { fontSize: 11, fontWeight: '700', color: COLORS.slate500 },
  progressTrack: { height: 6, borderRadius: 999, backgroundColor: COLORS.slate100, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.sky600 },
  docRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    paddingVertical: 4,
  },
  docName: { fontSize: 13, fontWeight: '700', color: COLORS.navy900 },
  docMeta: { fontSize: 11, color: COLORS.slate500, textTransform: 'capitalize' },
  notifItem: { borderBottomWidth: 1, borderBottomColor: COLORS.slate100, paddingBottom: 8 },
  notifTitle: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  notifBody: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  muted: { fontSize: 13, color: COLORS.slate500 },
  profileBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
  },
  profileBarText: { flex: 1, fontSize: 13, fontWeight: '700', color: COLORS.navy900 },
});
