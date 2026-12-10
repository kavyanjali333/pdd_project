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
import { LoadingView } from '../components/StateViews';

const CATEGORIES = ['Tourist', 'Student', 'Business', 'Work'];

export default function ApplyScreen({ route, navigation }) {
  const { user } = useAuth();
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    countrySlug: route?.params?.countrySlug || 'usa',
    visaCategory: route?.params?.visaCategory || 'Tourist',
    fullName: user?.fullName || '',
    email: user?.email || '',
    phone: user?.phone || '',
    dateOfBirth: '1996-05-14',
    nationality: user?.nationality || '',
    residentialAddress: user?.address || '',
    passportNumber: '',
    issuingCountry: user?.nationality || '',
    issueDate: '2022-01-10',
    expiryDate: '2032-01-09',
    intendedArrivalDate: '2027-04-10',
    intendedDepartureDate: '2027-04-22',
    travelPurpose: '',
    accommodationAddress: '',
  });

  useEffect(() => {
    api
      .get('/countries')
      .then((res) => setCountries(res.data.countries || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const submitForm = async (submitNow) => {
    if (
      !form.fullName.trim() ||
      !form.email.trim() ||
      !form.phone.trim() ||
      !form.nationality.trim() ||
      !form.residentialAddress.trim() ||
      !form.passportNumber.trim() ||
      !form.issuingCountry.trim() ||
      !form.travelPurpose.trim()
    ) {
      Alert.alert('Missing Fields', 'Please complete all required personal, passport, and travel fields.');
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        countrySlug: form.countrySlug,
        visaCategory: form.visaCategory,
        personalInfo: {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone,
          dateOfBirth: form.dateOfBirth,
          nationality: form.nationality,
          residentialAddress: form.residentialAddress,
        },
        passportDetails: {
          passportNumber: form.passportNumber,
          issuingCountry: form.issuingCountry,
          issueDate: form.issueDate,
          expiryDate: form.expiryDate,
        },
        travelDetails: {
          intendedArrivalDate: form.intendedArrivalDate,
          intendedDepartureDate: form.intendedDepartureDate,
          travelPurpose: form.travelPurpose,
          accommodationAddress: form.accommodationAddress,
        },
        submitNow,
      };
      const { data } = await api.post('/applications', payload);
      Alert.alert('Success', data.message);
      navigation.replace('ApplicationDetail', { id: data.application._id });
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingView label="Preparing visa form..." />;

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.heading}>1. Destination & Visa Type</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          {countries.map((c) => (
            <TouchableOpacity
              key={c._id}
              style={[styles.chip, form.countrySlug === c.slug && styles.chipActive]}
              onPress={() => setForm({ ...form, countrySlug: c.slug })}
            >
              <Text style={[styles.chipText, form.countrySlug === c.slug && { color: COLORS.white }]}>
                {c.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.rowWrap}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, form.visaCategory === cat && styles.chipSky]}
              onPress={() => setForm({ ...form, visaCategory: cat })}
            >
              <Text style={[styles.chipText, form.visaCategory === cat && { color: COLORS.white }]}>
                {cat}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>2. Personal Information</Text>
        <TextInput
          style={styles.input}
          placeholder="Full Name (as in Passport)"
          value={form.fullName}
          onChangeText={(v) => setForm({ ...form, fullName: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Email"
          autoCapitalize="none"
          value={form.email}
          onChangeText={(v) => setForm({ ...form, email: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Phone Number"
          value={form.phone}
          onChangeText={(v) => setForm({ ...form, phone: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Date of Birth (YYYY-MM-DD)"
          value={form.dateOfBirth}
          onChangeText={(v) => setForm({ ...form, dateOfBirth: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Nationality"
          value={form.nationality}
          onChangeText={(v) => setForm({ ...form, nationality: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Residential Address"
          value={form.residentialAddress}
          onChangeText={(v) => setForm({ ...form, residentialAddress: v })}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>3. Passport Details</Text>
        <TextInput
          style={styles.input}
          placeholder="Passport Number"
          autoCapitalize="characters"
          value={form.passportNumber}
          onChangeText={(v) => setForm({ ...form, passportNumber: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Issuing Country"
          value={form.issuingCountry}
          onChangeText={(v) => setForm({ ...form, issuingCountry: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Issue Date (YYYY-MM-DD)"
          value={form.issueDate}
          onChangeText={(v) => setForm({ ...form, issueDate: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Expiry Date (YYYY-MM-DD)"
          value={form.expiryDate}
          onChangeText={(v) => setForm({ ...form, expiryDate: v })}
        />
      </View>

      <View style={styles.card}>
        <Text style={styles.heading}>4. Travel Details</Text>
        <TextInput
          style={styles.input}
          placeholder="Intended Arrival (YYYY-MM-DD)"
          value={form.intendedArrivalDate}
          onChangeText={(v) => setForm({ ...form, intendedArrivalDate: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Intended Departure (YYYY-MM-DD)"
          value={form.intendedDepartureDate}
          onChangeText={(v) => setForm({ ...form, intendedDepartureDate: v })}
        />
        <TextInput
          style={[styles.input, { minHeight: 75, textAlignVertical: 'top' }]}
          multiline
          placeholder="Travel Purpose (tourism, study program, meetings...)"
          value={form.travelPurpose}
          onChangeText={(v) => setForm({ ...form, travelPurpose: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Hotel / Host Address (Optional)"
          value={form.accommodationAddress}
          onChangeText={(v) => setForm({ ...form, accommodationAddress: v })}
        />
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.draftBtn}
          disabled={submitting}
          onPress={() => submitForm(false)}
        >
          <Text style={styles.draftBtnText}>Save Draft</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={styles.submitBtn}
          disabled={submitting}
          onPress={() => submitForm(true)}
        >
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.submitBtnText}>Submit Application</Text>
          )}
        </TouchableOpacity>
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
  heading: { fontSize: 15, fontWeight: '800', color: COLORS.navy900 },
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
  chipSky: { backgroundColor: COLORS.sky600, borderColor: COLORS.sky600 },
  chipText: { fontSize: 12, fontWeight: '700', color: COLORS.slate700 },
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
  actions: { flexDirection: 'row', gap: 10 },
  draftBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  draftBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.navy900 },
  submitBtn: {
    flex: 1.4,
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  submitBtnText: { fontSize: 13, fontWeight: '700', color: COLORS.white },
});
