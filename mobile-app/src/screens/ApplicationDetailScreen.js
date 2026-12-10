import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import api, { getApiErrorMessage } from '../services/api';
import { COLORS } from '../theme/colors';
import StatusBadge from '../components/StatusBadge';
import CountryFlagBadge from '../components/CountryFlagBadge';
import ApplicationTimeline from '../components/ApplicationTimeline';
import { LoadingView } from '../components/StateViews';

export default function ApplicationDetailScreen({ route, navigation }) {
  const { id } = route.params;
  const [application, setApplication] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const loadDetail = useCallback(async () => {
    try {
      const { data } = await api.get(`/applications/${id}`);
      setApplication(data.application);
      setDocuments(data.documents || []);
      setPayments(data.payments || []);
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadDetail();
    }, [loadDetail])
  );

  const handleSubmitDraft = async () => {
    setBusy(true);
    try {
      const { data } = await api.post(`/applications/${id}/submit`, {});
      Alert.alert('Submitted', data.message);
      await loadDetail();
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  const handleDemoPayment = async () => {
    setBusy(true);
    try {
      const { data } = await api.post('/payments/create-order', {
        applicationId: id,
        includeGovernmentFeeEstimate: true,
      });
      const verify = await api.post('/payments/verify', {
        paymentId: data.payment._id,
        razorpayOrderId: data.checkoutConfig.razorpayOrderId,
      });
      Alert.alert(
        'Receipt Generated',
        `${verify.data.payment.receiptNumber} • Total $${verify.data.payment.totalAmountUsd} USD (${data.checkoutConfig.gatewayMode})`
      );
      await loadDetail();
    } catch (err) {
      Alert.alert('Payment Error', getApiErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <LoadingView label="Loading application..." />;
  if (!application) return null;

  const totalUsd =
    (application.estimatedGovernmentFeeUsd || 0) + (application.estimatedServiceFeeUsd || 0);

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <View style={styles.headRow}>
          <CountryFlagBadge isoCode={application.country?.isoCode || 'US'} size={48} />
          <View style={{ flex: 1 }}>
            <Text style={styles.ref}>{application.referenceNumber}</Text>
            <Text style={styles.title}>
              {application.country?.name} — {application.visaCategory}
            </Text>
            <Text style={styles.sub}>
              Passport: {application.passportDetails?.passportNumberMasked}
            </Text>
          </View>
        </View>
        <View style={styles.badgesRow}>
          <StatusBadge status={application.status} />
          <StatusBadge status={application.paymentStatus} />
        </View>

        {['Draft', 'Documents Required'].includes(application.status) && (
          <TouchableOpacity style={styles.primaryBtn} onPress={handleSubmitDraft} disabled={busy}>
            <Text style={styles.btnText}>Submit Application</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Tracking Timeline</Text>
        <ApplicationTimeline
          currentStatus={application.status}
          history={application.statusHistory || []}
        />
      </View>

      <View style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={styles.sectionTitle}>Documents ({documents.length})</Text>
          <TouchableOpacity
            onPress={() => navigation.navigate('Documents', { applicationId: application._id })}
          >
            <Text style={styles.link}>+ Upload & Verify</Text>
          </TouchableOpacity>
        </View>
        {documents.length === 0 ? (
          <Text style={styles.muted}>No documents attached yet.</Text>
        ) : (
          documents.map((doc) => (
            <View key={doc._id} style={styles.docBox}>
              <Text style={styles.docName}>{doc.originalName}</Text>
              <StatusBadge status={doc.verificationStatus} />
            </View>
          ))
        )}
      </View>

      <View style={styles.card}>
        <Text style={styles.sectionTitle}>Fee Breakdown & Test Payment</Text>
        <View style={styles.feeRow}>
          <Text style={styles.muted}>Estimated Government Fee</Text>
          <Text style={styles.bold}>${application.estimatedGovernmentFeeUsd} USD</Text>
        </View>
        <View style={styles.feeRow}>
          <Text style={styles.muted}>Platform Service Fee</Text>
          <Text style={styles.bold}>${application.estimatedServiceFeeUsd} USD</Text>
        </View>
        <View style={styles.feeTotal}>
          <Text style={styles.bold}>Total</Text>
          <Text style={styles.totalVal}>${totalUsd} USD</Text>
        </View>

        {application.paymentStatus !== 'Paid' ? (
          <TouchableOpacity style={styles.skyBtn} onPress={handleDemoPayment} disabled={busy}>
            {busy ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.btnText}>Complete Test Mode Payment</Text>
            )}
          </TouchableOpacity>
        ) : (
          payments.map((p) => (
            <View key={p._id} style={styles.receiptBox}>
              <Text style={styles.bold}>Receipt: {p.receiptNumber}</Text>
              <StatusBadge status={p.status} />
            </View>
          ))
        )}
      </View>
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
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  ref: { fontSize: 11, fontWeight: '800', color: COLORS.sky700 },
  title: { fontSize: 18, fontWeight: '800', color: COLORS.navy900 },
  sub: { fontSize: 12, color: COLORS.slate500 },
  badgesRow: { flexDirection: 'row', gap: 8 },
  primaryBtn: {
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 11,
    alignItems: 'center',
  },
  skyBtn: {
    backgroundColor: COLORS.sky600,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  btnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 15, fontWeight: '800', color: COLORS.navy900 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  link: { fontSize: 12, fontWeight: '700', color: COLORS.sky600 },
  muted: { fontSize: 13, color: COLORS.slate500 },
  docBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.slate50,
    borderRadius: 10,
    padding: 10,
  },
  docName: { fontSize: 12, fontWeight: '700', color: COLORS.navy900, flex: 1, marginRight: 8 },
  feeRow: { flexDirection: 'row', justifyContent: 'space-between' },
  feeTotal: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.slate100,
    paddingTop: 8,
  },
  bold: { fontSize: 13, fontWeight: '700', color: COLORS.navy900 },
  totalVal: { fontSize: 15, fontWeight: '800', color: COLORS.navy900 },
  receiptBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.emerald50,
    borderRadius: 10,
    padding: 10,
  },
});
