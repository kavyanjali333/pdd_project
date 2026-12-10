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

export default function LoginScreen({ navigation }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      Alert.alert('Validation', 'Email and password are required.');
      return;
    }
    setSubmitting(true);
    try {
      await login(email.trim(), password);
    } catch (err) {
      Alert.alert('Sign In Failed', getApiErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.title}>Sign In</Text>
        <Text style={styles.sub}>Access your visa applications, OCR checks, and tracking.</Text>

        <Text style={styles.label}>Email Address</Text>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          placeholder="you@example.com"
        />

        <Text style={styles.label}>Password</Text>
        <TextInput
          style={styles.input}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          placeholder="••••••••"
        />

        <TouchableOpacity style={styles.btn} onPress={handleLogin} disabled={submitting}>
          {submitting ? (
            <ActivityIndicator color={COLORS.white} />
          ) : (
            <Text style={styles.btnText}>Sign In</Text>
          )}
        </TouchableOpacity>

        {typeof __DEV__ !== 'undefined' && __DEV__ ? (
          <View style={styles.demoBox}>
            <Text style={styles.demoTitle}>Development Demo Helpers:</Text>
            <View style={styles.demoRow}>
              <TouchableOpacity
                style={styles.demoBtn}
                onPress={() => {
                  setEmail('demo@hasslefreevisa.local');
                  setPassword('DemoUser@123');
                }}
              >
                <Text style={styles.demoBtnText}>Fill Demo User</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.demoBtn}
                onPress={() => {
                  setEmail('admin@hasslefreevisa.local');
                  setPassword('AdminVisa@123');
                }}
              >
                <Text style={styles.demoBtnText}>Fill Demo Admin</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={styles.switchLink}>New here? Create an Applicant Account</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, paddingTop: 28 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 20,
    gap: 10,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.navy900 },
  sub: { fontSize: 13, color: COLORS.slate500, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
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
    marginTop: 8,
  },
  btnText: { color: COLORS.white, fontSize: 14, fontWeight: '700' },
  demoBox: {
    backgroundColor: COLORS.sky50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.sky200,
    padding: 12,
    marginTop: 6,
    gap: 8,
  },
  demoTitle: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  demoRow: { flexDirection: 'row', gap: 8 },
  demoBtn: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
  },
  demoBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  switchLink: {
    marginTop: 10,
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.sky600,
  },
});
