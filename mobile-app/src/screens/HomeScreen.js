import React, { useEffect, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api from '../services/api';
import { COLORS } from '../theme/colors';
import CountryFlagBadge from '../components/CountryFlagBadge';
import { LoadingView } from '../components/StateViews';

const VISA_SERVICES = [
  { key: 'Tourist', icon: 'airplane-outline', desc: 'Itineraries & e-Visa checklists' },
  { key: 'Student', icon: 'school-outline', desc: 'University offer & study funds' },
  { key: 'Business', icon: 'business-outline', desc: 'Invitations & trade missions' },
  { key: 'Work', icon: 'briefcase-outline', desc: 'Sponsored permits & skills' },
];

export default function HomeScreen({ navigation }) {
  const [search, setSearch] = useState('');
  const [popular, setPopular] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/countries?popular=true')
      .then((res) => setPopular((res.data.countries || []).slice(0, 6)))
      .catch(() => setPopular([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = () => {
    navigation.navigate('CountriesTab', {
      screen: 'Countries',
      params: { initialSearch: search.trim() },
    });
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      {/* Hero Banner */}
      <View style={styles.heroCard}>
        <View style={styles.pill}>
          <Ionicons name="shield-checkmark" size={14} color={COLORS.sky400} />
          <Text style={styles.pillText}>AI-Powered Visa Readiness & Tracking</Text>
        </View>
        <Text style={styles.heroTitle}>Navigate Global Visas with Clarity & Confidence</Text>
        <Text style={styles.heroSubtitle}>
          Compare 15+ destinations, run transparent eligibility readiness checks, verify documents
          with OCR, and track every stage on mobile.
        </Text>

        {/* Search Input */}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color={COLORS.slate400} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search destination (Japan, Germany, USA)..."
            placeholderTextColor={COLORS.slate400}
            returnKeyType="search"
            onSubmitEditing={handleSearch}
          />
          <TouchableOpacity style={styles.searchBtn} onPress={handleSearch}>
            <Text style={styles.searchBtnText}>Go</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Tools Row */}
        <View style={styles.quickRow}>
          <TouchableOpacity
            style={styles.quickBtnSky}
            onPress={() => navigation.navigate('Eligibility')}
          >
            <Ionicons name="sparkles" size={15} color={COLORS.white} />
            <Text style={styles.quickBtnText}>Readiness AI</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtnOutline}
            onPress={() => navigation.navigate('Compare')}
          >
            <Ionicons name="git-compare-outline" size={15} color={COLORS.white} />
            <Text style={styles.quickBtnText}>Compare</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.quickBtnOutline}
            onPress={() => navigation.navigate('ChatbotTab')}
          >
            <Ionicons name="chatbubbles-outline" size={15} color={COLORS.white} />
            <Text style={styles.quickBtnText}>AI Guide</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Visa Services */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Visa Categories</Text>
        <TouchableOpacity onPress={() => navigation.navigate('CountriesTab')}>
          <Text style={styles.linkText}>Explore All &rarr;</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.servicesGrid}>
        {VISA_SERVICES.map((svc) => (
          <TouchableOpacity
            key={svc.key}
            style={styles.serviceCard}
            onPress={() =>
              navigation.navigate('CountriesTab', {
                screen: 'Countries',
                params: { initialCategory: svc.key },
              })
            }
          >
            <View style={styles.serviceIcon}>
              <Ionicons name={svc.icon} size={20} color={COLORS.sky400} />
            </View>
            <Text style={styles.serviceTitle}>{svc.key} Visa</Text>
            <Text style={styles.serviceDesc}>{svc.desc}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Popular Destinations */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Popular Destinations</Text>
        <TouchableOpacity onPress={() => navigation.navigate('CountriesTab')}>
          <Text style={styles.linkText}>View 15+ &rarr;</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <LoadingView label="Loading destinations..." />
      ) : (
        <View style={styles.countryList}>
          {popular.map((c) => (
            <TouchableOpacity
              key={c._id}
              style={styles.countryCard}
              onPress={() =>
                navigation.navigate('VisaDetails', { slug: c.slug, name: c.name })
              }
            >
              <View style={styles.countryTop}>
                <CountryFlagBadge isoCode={c.isoCode} size={44} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.countryName}>{c.name}</Text>
                  <Text style={styles.countryRegion}>
                    {c.region} • Est. from ${c.startingFeeUsd} USD
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={COLORS.slate400} />
              </View>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* How It Works & More */}
      <TouchableOpacity
        style={styles.infoBanner}
        onPress={() => navigation.navigate('MoreInfo')}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.infoTitle}>How It Works • FAQs • Contact Support</Text>
          <Text style={styles.infoSub}>
            Learn about our 6-stage tracking, OCR checks, and official portal disclaimers.
          </Text>
        </View>
        <Ionicons name="arrow-forward-circle" size={26} color={COLORS.sky600} />
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 18, paddingBottom: 32 },
  heroCard: {
    backgroundColor: COLORS.navy900,
    borderRadius: 22,
    padding: 20,
    gap: 12,
  },
  pill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  pillText: { color: COLORS.sky200, fontSize: 11, fontWeight: '700' },
  heroTitle: { color: COLORS.white, fontSize: 23, fontWeight: '800', lineHeight: 30 },
  heroSubtitle: { color: '#CBD5E1', fontSize: 13, lineHeight: 19 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 14,
    paddingLeft: 12,
    paddingRight: 6,
    paddingVertical: 5,
    gap: 8,
  },
  searchInput: { flex: 1, fontSize: 13, color: COLORS.navy900, paddingVertical: 6 },
  searchBtn: {
    backgroundColor: COLORS.sky600,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  searchBtnText: { color: COLORS.white, fontWeight: '700', fontSize: 13 },
  quickRow: { flexDirection: 'row', gap: 8 },
  quickBtnSky: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.sky600,
    borderRadius: 12,
    paddingVertical: 10,
  },
  quickBtnOutline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: COLORS.navy800,
    borderRadius: 12,
    paddingVertical: 10,
  },
  quickBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: 18, fontWeight: '800', color: COLORS.navy900 },
  linkText: { fontSize: 13, fontWeight: '700', color: COLORS.sky600 },
  servicesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  serviceCard: {
    width: '48.3%',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
    gap: 6,
  },
  serviceIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: COLORS.navy900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  serviceTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy900, marginTop: 4 },
  serviceDesc: { fontSize: 12, color: COLORS.slate500 },
  countryList: { gap: 10 },
  countryCard: {
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
  },
  countryTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  countryName: { fontSize: 15, fontWeight: '800', color: COLORS.navy900 },
  countryRegion: { fontSize: 12, color: COLORS.slate500, marginTop: 2 },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.sky50,
    borderWidth: 1,
    borderColor: COLORS.sky200,
    borderRadius: 16,
    padding: 16,
  },
  infoTitle: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  infoSub: { fontSize: 12, color: COLORS.slate700, marginTop: 2 },
});
