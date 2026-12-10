import React, { useState } from 'react';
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
import { COLORS } from '../theme/colors';

const FAQS = [
  {
    q: 'Does Hassle-Free Visa guarantee embassy approval?',
    a: 'No. Our AI OCR and Eligibility tools check readability and prerequisites only. Final visa decisions always rest with the official government authority.',
  },
  {
    q: 'How does AI OCR check my documents?',
    a: 'Uploaded passports, photos, and bank statements are sent securely to the Python OpenCV & Tesseract OCR service to check resolution, blur, expiry dates, and key fields.',
  },
  {
    q: 'Are government fees and service fees separated?',
    a: 'Yes. Estimated government visa fees and platform service fees are itemized separately in every application and receipt.',
  },
];

export default function MoreInfoScreen() {
  const [section, setSection] = useState('about');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [sending, setSending] = useState(false);

  const submitContact = async () => {
    if (!form.name || !form.email || !form.subject || form.message.length < 10) {
      Alert.alert('Validation', 'Please fill all fields (message at least 10 characters).');
      return;
    }
    setSending(true);
    try {
      const { data } = await api.post('/contact', form);
      Alert.alert('Inquiry Sent', data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch (err) {
      Alert.alert('Error', getApiErrorMessage(err));
    } finally {
      setSending(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.tabs}>
        {[
          { id: 'about', label: 'About & Steps' },
          { id: 'faqs', label: 'FAQs' },
          { id: 'contact', label: 'Contact Us' },
        ].map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[styles.tab, section === t.id && styles.tabActive]}
            onPress={() => setSection(t.id)}
          >
            <Text style={[styles.tabText, section === t.id && { color: COLORS.white }]}>
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {section === 'about' && (
        <View style={styles.card}>
          <Text style={styles.heading}>About Hassle-Free Visa Assistance</Text>
          <Text style={styles.body}>
            We unify destination research, transparent eligibility readiness scoring, Python-powered
            OCR document pre-checks, and 6-stage application tracking across web and mobile.
          </Text>
          <Text style={styles.subHeading}>6-Stage Tracking Lifecycle</Text>
          <Text style={styles.body}>
            1. Draft → 2. Submitted → 3. Under Verification → 4. Documents Required → 5. Processing →
            6. Completed
          </Text>
        </View>
      )}

      {section === 'faqs' && (
        <View style={{ gap: 10 }}>
          {FAQS.map((f) => (
            <View key={f.q} style={styles.card}>
              <Text style={styles.subHeading}>{f.q}</Text>
              <Text style={styles.body}>{f.a}</Text>
            </View>
          ))}
        </View>
      )}

      {section === 'contact' && (
        <View style={styles.card}>
          <Text style={styles.heading}>Contact Support</Text>
          <TextInput
            style={styles.input}
            placeholder="Full Name"
            value={form.name}
            onChangeText={(v) => setForm({ ...form, name: v })}
          />
          <TextInput
            style={styles.input}
            placeholder="Email Address"
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            onChangeText={(v) => setForm({ ...form, email: v })}
          />
          <TextInput
            style={styles.input}
            placeholder="Subject"
            value={form.subject}
            onChangeText={(v) => setForm({ ...form, subject: v })}
          />
          <TextInput
            style={[styles.input, { minHeight: 90, textAlignVertical: 'top' }]}
            placeholder="Message (min 10 characters)"
            multiline
            value={form.message}
            onChangeText={(v) => setForm({ ...form, message: v })}
          />
          <TouchableOpacity style={styles.btn} onPress={submitContact} disabled={sending}>
            {sending ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.btnText}>Send Inquiry</Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  tabs: { flexDirection: 'row', gap: 8 },
  tab: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
  },
  tabActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  tabText: { fontSize: 12, fontWeight: '700', color: COLORS.slate700 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 16,
    gap: 10,
  },
  heading: { fontSize: 18, fontWeight: '800', color: COLORS.navy900 },
  subHeading: { fontSize: 14, fontWeight: '800', color: COLORS.navy900, marginTop: 4 },
  body: { fontSize: 13, color: COLORS.slate700, lineHeight: 19 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 12,
    backgroundColor: COLORS.slate50,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 13,
    color: COLORS.navy900,
  },
  btn: {
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
  },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
});
