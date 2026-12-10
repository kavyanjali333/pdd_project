import React, { useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { COLORS } from '../theme/colors';
import CountryFlagBadge from '../components/CountryFlagBadge';
import { LoadingView } from '../components/StateViews';

export default function VisaDetailsScreen({ route, navigation }) {
  const { slug } = route.params;
  const { isAuthenticated } = useAuth();
  const [country, setCountry] = useState(null);
  const [visaTypes, setVisaTypes] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('Tourist');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    api
      .get(`/countries/${slug}`)
      .then((res) => {
        setCountry(res.data.country);
        const list = res.data.visaTypes || [];
        setVisaTypes(list);
        if (list.length > 0) setSelectedCategory(list[0].category);
      })
      .catch((err) => setError(getApiErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [slug]);

  if (loading) return <LoadingView label="Loading visa details..." />;
  if (error || !country) {
    return (
      <View style={styles.centerErr}>
        <Text style={styles.errText}>{error || 'Country not found.'}</Text>
      </View>
    );
  }

  const activeVisa = visaTypes.find((v) => v.category === selectedCategory) || visaTypes[0];

  const handleApply = () => {
    if (!isAuthenticated) {
      navigation.navigate('Login');
      return;
    }
    navigation.navigate('Apply', {
      countrySlug: country.slug,
      visaCategory: activeVisa?.category || 'Tourist',
    });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Country Header */}
      <View style={styles.headerCard}>
        <View style={styles.headerTop}>
          <CountryFlagBadge isoCode={country.isoCode} size={56} />
          <View style={{ flex: 1 }}>
            <Text style={styles.regionBadge}>{country.region}</Text>
            <Text style={styles.title}>{country.name} Visa Guide</Text>
            <Text style={styles.sub}>
              Capital: {country.capital} • Currency: {country.currency}
            </Text>
          </View>
        </View>
        <Text style={styles.desc}>{country.description}</Text>

        <View style={styles.actionRow}>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => Linking.openURL(country.officialPortalUrl)}
          >
            <Ionicons name="open-outline" size={15} color={COLORS.navy900} />
            <Text style={styles.secondaryBtnText}>Official Portal</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.secondaryBtn}
            onPress={() => navigation.navigate('Compare', { slugs: [country.slug] })}
          >
            <Ionicons name="git-compare-outline" size={15} color={COLORS.navy900} />
            <Text style={styles.secondaryBtnText}>Compare</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Visa Category Tabs */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.tabs}>
        {visaTypes.map((vt) => {
          const active = vt.category === activeVisa?.category;
          return (
            <TouchableOpacity
              key={vt._id}
              style={[styles.tabBtn, active && styles.tabBtnActive]}
              onPress={() => setSelectedCategory(vt.category)}
            >
              <Text style={[styles.tabText, active && styles.tabTextActive]}>{vt.category}</Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {activeVisa ? (
        <>
          <View style={styles.card}>
            <Text style={styles.visaTitle}>{activeVisa.title}</Text>
            <Text style={styles.visaDesc}>{activeVisa.description}</Text>

            <View style={styles.metricsGrid}>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Est. Govt Fee</Text>
                <Text style={styles.metricVal}>${activeVisa.estimatedGovernmentFeeUsd} USD</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Service Fee</Text>
                <Text style={styles.metricVal}>${activeVisa.estimatedServiceFeeUsd} USD</Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Est. Processing</Text>
                <Text style={styles.metricVal}>
                  {activeVisa.estimatedProcessingDaysMin}-{activeVisa.estimatedProcessingDaysMax} days
                </Text>
              </View>
              <View style={styles.metricBox}>
                <Text style={styles.metricLabel}>Validity</Text>
                <Text style={styles.metricVal}>{activeVisa.validityPeriod}</Text>
              </View>
            </View>

            <View style={styles.ctaRow}>
              <TouchableOpacity style={styles.primaryBtn} onPress={handleApply}>
                <Text style={styles.primaryBtnText}>
                  {isAuthenticated ? `Apply for ${activeVisa.category}` : 'Sign In to Apply'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.skyBtn}
                onPress={() =>
                  navigation.navigate('Eligibility', {
                    countrySlug: country.slug,
                    visaCategory: activeVisa.category,
                  })
                }
              >
                <Text style={styles.primaryBtnText}>Check Readiness</Text>
              </TouchableOpacity>
            </View>
          </View>

          {/* Requirements */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Document Checklist</Text>
            {(activeVisa.requirements || []).map((req) => (
              <View key={req._id} style={styles.reqBox}>
                <View style={styles.reqTop}>
                  <Text style={styles.reqTitle}>{req.title}</Text>
                  <Text style={styles.reqTag}>{req.isMandatory ? 'Mandatory' : 'Optional'}</Text>
                </View>
                <Text style={styles.reqDesc}>{req.description}</Text>
              </View>
            ))}
          </View>

          <View style={styles.disclaimerBox}>
            <Ionicons name="warning-outline" size={18} color={COLORS.amber700} />
            <Text style={styles.disclaimerText}>{country.disclaimer}</Text>
          </View>
        </>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  centerErr: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  errText: { color: COLORS.rose700, fontWeight: '700' },
  headerCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 16,
    gap: 10,
  },
  headerTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  regionBadge: { fontSize: 11, fontWeight: '800', color: COLORS.sky600, textTransform: 'uppercase' },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.navy900 },
  sub: { fontSize: 12, color: COLORS.slate500 },
  desc: { fontSize: 13, color: COLORS.slate700, lineHeight: 19 },
  actionRow: { flexDirection: 'row', gap: 10, marginTop: 4 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 12,
    paddingVertical: 10,
  },
  secondaryBtnText: { fontSize: 12, fontWeight: '700', color: COLORS.navy900 },
  tabs: { gap: 8 },
  tabBtn: {
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  tabBtnActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  tabText: { fontSize: 13, fontWeight: '700', color: COLORS.slate700 },
  tabTextActive: { color: COLORS.white },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 16,
    gap: 12,
  },
  visaTitle: { fontSize: 17, fontWeight: '800', color: COLORS.navy900 },
  visaDesc: { fontSize: 13, color: COLORS.slate700 },
  metricsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  metricBox: {
    width: '48.5%',
    backgroundColor: COLORS.slate50,
    borderRadius: 12,
    padding: 10,
  },
  metricLabel: { fontSize: 11, color: COLORS.slate500 },
  metricVal: { fontSize: 13, fontWeight: '800', color: COLORS.navy900, marginTop: 2 },
  ctaRow: { flexDirection: 'row', gap: 10 },
  primaryBtn: {
    flex: 1,
    backgroundColor: COLORS.navy900,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  skyBtn: {
    flex: 1,
    backgroundColor: COLORS.sky600,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryBtnText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  sectionTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  reqBox: {
    backgroundColor: COLORS.slate50,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 12,
    gap: 4,
  },
  reqTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  reqTitle: { fontSize: 13, fontWeight: '700', color: COLORS.navy900, flex: 1 },
  reqTag: { fontSize: 10, fontWeight: '800', color: COLORS.sky700 },
  reqDesc: { fontSize: 12, color: COLORS.slate700 },
  disclaimerBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    backgroundColor: COLORS.amber50,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
  },
  disclaimerText: { flex: 1, fontSize: 12, color: COLORS.amber700, lineHeight: 17 },
});
