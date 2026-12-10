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
import { useAuth } from '../context/AuthContext';
import { getApiErrorMessage } from '../services/api';
import { COLORS } from '../theme/colors';

export default function RegisterScreen({ navigation }) {
  const { register } = useAuth();
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    nationality: '',
    password: '',
    confirmPassword: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    if (!form.fullName.trim() || !form.email.trim() || form.password.length < 8) {
      Alert.alert('Validation', 'Name, valid email, and password (min 8 chars) are required.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      Alert.alert('Validation', 'Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        nationality: form.nationality,
        password: form.password,
      });
    } catch (err) {
      Alert.alert('Registration Failed', getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Create Account</Text>
        <Text style={styles.sub}>Save visa drafts, run AI OCR checks, and track status.</Text>

        <TextInput
          style={styles.input}
          placeholder="Full Name"
          value={form.fullName}
          onChangeText={(v) => setForm({ ...form, fullName: v })}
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
          placeholder="Phone (Optional)"
          keyboardType="phone-pad"
          value={form.phone}
          onChangeText={(v) => setForm({ ...form, phone: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Nationality (e.g., India)"
          value={form.nationality}
          onChangeText={(v) => setForm({ ...form, nationality: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Password (min 8 chars)"
          secureTextEntry
          value={form.password}
          onChangeText={(v) => setForm({ ...form, password: v })}
        />
        <TextInput
          style={styles.input}
          placeholder="Confirm Password"
          secureTextEntry
          value={form.confirmPassword}
          onChangeText={(v) => setForm({ ...form, confirmPassword: v })}
        />

        <TouchableOpacity style={styles.btn} onPress={handleRegister} disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.btnText}>Create Account</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={styles.switchLink}>Already have an account? Sign In</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, paddingTop: 20, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 20,
    gap: 11,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy900 },
  sub: { fontSize: 13, color: COLORS.slate500, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 12,
    backgroundColor: COLORS.slate50,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
    color: COLORS.navy900,
  },
  btn: {
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 13,
    alignItems: 'center',
    marginTop: 6,
  },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  switchLink: {
    marginTop: 8,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.sky600,
  },
});
