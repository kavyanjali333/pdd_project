import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';

const CATEGORIES = ['Tourist', 'Student', 'Business', 'Work'];

export default function EligibilityScreen({ route }) {
  const { user } = useAuth();
  const [countries, setCountries] = useState([]);
  const [form, setForm] = useState({
    nationality: user?.nationality || '',
    destinationSlug: route?.params?.countrySlug || 'usa',
    visaCategory: route?.params?.visaCategory || 'Tourist',
    passportValidityMonths: '12',
    financialCoverage: 'moderate',
    employmentOrStudyStatus: 'employed',
    hasConfirmedAdmissionOrOffer: false,
    hasSponsorOrInvitation: false,
    hasHealthInsurance: true,
    priorVisaRefusal: false,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  useEffect(() => {
    api
      .get('/countries')
      .then((res) => setCountries(res.data.countries || []))
      .catch(() => {});
  }, []);

  const assess = async () => {
    if (!form.nationality.trim()) {
      Alert.alert('Required', 'Please enter your nationality.');
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/eligibility/assess', {
        ...form,
        passportValidityMonths: Number(form.passportValidityMonths) || 0,
      });
      setResult(data.assessment);
    } catch (err) {
      Alert.alert('Assessment Failed', getApiErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Visa Readiness Questionnaire</Text>

        <Text style={styles.label}>Your Nationality</Text>
        <TextInput
          style={styles.input}
          value={form.nationality}
          onChangeText={(v) => setForm({ ...form, nationality: v })}
          placeholder="e.g., India"
        />

        <Text style={styles.label}>Destination Country</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {countries.map((c) => (
            <TouchableOpacity
              key={c._id}
              style={[styles.chip, form.destinationSlug === c.slug && styles.chipActive]}
              onPress={() => setForm({ ...form, destinationSlug: c.slug })}
            >
              <Text
                style={[
                  styles.chipText,
                  form.destinationSlug === c.slug && { color: COLORS.white },
                ]}
              >
                {c.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.label}>Visa Category</Text>
        <View style={styles.rowWrap}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, form.visaCategory === cat && styles.chipActive]}
              onPress={() => setForm({ ...form, visaCategory: cat })}
            >
              <Text style={[styles.chipText, form.visaCategory === cat && { color: COLORS.white }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Passport Validity Remaining (Months)</Text>
        <TextInput
          style={styles.input}
          keyboardType="numeric"
          value={form.passportValidityMonths}
          onChangeText={(v) => setForm({ ...form, passportValidityMonths: v })}
        />

        <Text style={styles.label}>Financial Coverage</Text>
        <View style={styles.rowWrap}>
          {[
            { id: 'strong', label: 'Strong' },
            { id: 'moderate', label: 'Moderate' },
            { id: 'limited', label: 'Limited' },
          ].map((f) => (
            <TouchableOpacity
              key={f.id}
              style={[styles.chip, form.financialCoverage === f.id && styles.chipActive]}
              onPress={() => setForm({ ...form, financialCoverage: f.id })}
            >
              <Text
                style={[
                  styles.chipText,
                  form.financialCoverage === f.id && { color: COLORS.white },
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Admission Letter / Job Offer</Text>
          <Switch
            value={form.hasConfirmedAdmissionOrOffer}
            onValueChange={(v) => setForm({ ...form, hasConfirmedAdmissionOrOffer: v })}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Host Invitation / Sponsorship</Text>
          <Switch
            value={form.hasSponsorOrInvitation}
            onValueChange={(v) => setForm({ ...form, hasSponsorOrInvitation: v })}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Travel / Health Insurance</Text>
          <Switch
            value={form.hasHealthInsurance}
            onValueChange={(v) => setForm({ ...form, hasHealthInsurance: v })}
          />
        </View>
        <View style={styles.switchRow}>
          <Text style={styles.switchLabel}>Prior Visa Refusal</Text>
          <Switch
            value={form.priorVisaRefusal}
            onValueChange={(v) => setForm({ ...form, priorVisaRefusal: v })}
          />
        </View>

        <TouchableOpacity style={styles.btn} onPress={assess} disabled={loading}>
          {loading ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.btnText}>Calculate Readiness Score</Text>
          )}
        </TouchableOpacity>
      </View>

      {result ? (
        <View style={styles.card}>
          <View style={styles.scoreRow}>
            <View>
              <Text style={styles.scoreMeta}>
                {result.destination} • {result.visaCategory}
              </Text>
              <Text style={styles.scoreLevel}>{result.readinessLevel}</Text>
            </View>
            <View style={styles.scoreBadge}>
              <Text style={styles.scoreNum}>{result.readinessScore}</Text>
              <Text style={styles.scoreMax}>/ 100</Text>
            </View>
          </View>

          {result.breakdown.map((b) => (
            <View key={b.factor} style={styles.factorBox}>
              <View style={styles.factorTop}>
                <Text style={styles.factorName}>{b.factor}</Text>
                <Text style={styles.factorScore}>
                  {b.score}/{b.max}
                </Text>
              </View>
              <View style={styles.barBg}>
                <View style={[styles.barFill, { width: `${(b.score / b.max) * 100}%` }]} />
              </View>
              <Text style={styles.factorNote}>{b.note}</Text>
            </View>
          ))}

          {result.missingInformation.length > 0 && (
            <View style={styles.alertRose}>
              <Text style={styles.alertTitle}>Missing Information</Text>
              {result.missingInformation.map((m) => (
                <Text key={m} style={styles.alertBody}>• {m}</Text>
              ))}
            </View>
          )}

          {result.potentialConcerns.length > 0 && (
            <View style={styles.alertAmber}>
              <Text style={styles.alertTitle}>Potential Concerns</Text>
              {result.potentialConcerns.map((c) => (
                <Text key={c} style={styles.alertBody}>• {c}</Text>
              ))}
            </View>
          )}

          <Text style={styles.disclaimer}>{result.disclaimer}</Text>
        </View>
      ) : null}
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
  title: { fontSize: 18, fontWeight: '800', color: COLORS.navy900 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.navy900, marginTop: 4 },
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
  chips: { gap: 8 },
  rowWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.slate700 },
  switchRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  switchLabel: { fontSize: 13, color: COLORS.navy900, fontWeight: '600' },
  btn: {
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  scoreRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  scoreMeta: { fontSize: 11, fontWeight: '800', color: COLORS.sky600, textTransform: 'uppercase' },
  scoreLevel: { fontSize: 20, fontWeight: '800', color: COLORS.navy900 },
  scoreBadge: {
    backgroundColor: COLORS.navy900,
    borderRadius: 16,
    width: 64,
    height: 64,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreNum: { color: COLORS.white, fontSize: 20, fontWeight: '800' },
  scoreMax: { color: COLORS.sky200, fontSize: 10 },
  factorBox: { backgroundColor: COLORS.slate50, borderRadius: 12, padding: 10, gap: 5 },
  factorTop: { flexDirection: 'row', justifyContent: 'space-between' },
  factorName: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  factorScore: { fontSize: 12, fontWeight: '800', color: COLORS.sky700 },
  barBg: { height: 7, borderRadius: 999, backgroundColor: COLORS.slate200, overflow: 'hidden' },
  barFill: { height: '100%', backgroundColor: COLORS.sky600 },
  factorNote: { fontSize: 11, color: COLORS.slate500 },
  alertRose: { backgroundColor: COLORS.rose50, borderRadius: 12, padding: 10, gap: 3 },
  alertAmber: { backgroundColor: COLORS.amber50, borderRadius: 12, padding: 10, gap: 3 },
  alertTitle: { fontSize: 12, fontWeight: '800', color: COLORS.navy900 },
  alertBody: { fontSize: 12, color: COLORS.slate700 },
  disclaimer: { fontSize: 11, color: COLORS.slate500, fontStyle: 'italic' },
});
