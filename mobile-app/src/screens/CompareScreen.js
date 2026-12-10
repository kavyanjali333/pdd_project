import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import api from '../services/api';
import { COLORS } from '../theme/colors';
import CountryFlagBadge from '../components/CountryFlagBadge';
import { LoadingView } from '../components/StateViews';

const CATEGORIES = ['Tourist', 'Student', 'Business', 'Work'];

export default function CompareScreen({ route }) {
  const [allCountries, setAllCountries] = useState([]);
  const [selectedSlugs, setSelectedSlugs] = useState(
    route?.params?.slugs?.length ? route.params.slugs : ['usa', 'uk', 'canada']
  );
  const [category, setCategory] = useState('Tourist');
  const [compared, setCompared] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get('/countries')
      .then((res) => setAllCountries(res.data.countries || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (selectedSlugs.length === 0) {
      setCompared([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    api
      .get(`/countries/compare?slugs=${selectedSlugs.join(',')}&category=${category}`)
      .then((res) => setCompared(res.data.compared || []))
      .catch(() => setCompared([]))
      .finally(() => setLoading(false));
  }, [selectedSlugs, category]);

  const toggleSlug = (slug) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug)
        ? prev.filter((s) => s !== slug)
        : prev.length < 4
          ? [...prev, slug]
          : [...prev.slice(1), slug]
    );
  };

  return (
    <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Compare Countries (up to 4)</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.row}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[styles.catBtn, category === cat && styles.catBtnActive]}
            onPress={() => setCategory(cat)}
          >
            <Text style={[styles.catText, category === cat && { color: COLORS.white }]}>{cat}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      <View style={styles.pillBox}>
        {allCountries.map((c) => {
          const active = selectedSlugs.includes(c.slug);
          return (
            <TouchableOpacity
              key={c._id}
              style={[styles.countryPill, active && styles.countryPillActive]}
              onPress={() => toggleSlug(c.slug)}
            >
              <CountryFlagBadge isoCode={c.isoCode} size={22} />
              <Text style={[styles.pillText, active && { color: COLORS.sky700 }]}>{c.name}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {loading ? (
        <LoadingView label="Comparing destinations..." />
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator>
          <View style={styles.table}>
            {compared.map((c) => {
              const v = c.visaTypes?.find((vt) => vt.category === category);
              return (
                <View key={c._id} style={styles.colCard}>
                  <View style={styles.colHead}>
                    <CountryFlagBadge isoCode={c.isoCode} size={34} />
                    <Text style={styles.colName}>{c.name}</Text>
                  </View>
                  <Text style={styles.colRow}>
                    <Text style={styles.bold}>Visa: </Text>
                    {v ? v.title : 'N/A'}
                  </Text>
                  <Text style={styles.colRow}>
                    <Text style={styles.bold}>Est. Govt Fee: </Text>
                    {v ? `$${v.estimatedGovernmentFeeUsd} USD` : 'N/A'}
                  </Text>
                  <Text style={styles.colRow}>
                    <Text style={styles.bold}>Service Fee: </Text>
                    {v ? `$${v.estimatedServiceFeeUsd} USD` : 'N/A'}
                  </Text>
                  <Text style={styles.colRow}>
                    <Text style={styles.bold}>Processing: </Text>
                    {v ? `${v.estimatedProcessingDaysMin}-${v.estimatedProcessingDaysMax} days` : 'N/A'}
                  </Text>
                  <Text style={styles.colRow}>
                    <Text style={styles.bold}>Validity: </Text>
                    {v?.validityPeriod || 'N/A'}
                  </Text>
                  <Text style={styles.colRow}>
                    <Text style={styles.bold}>Docs Required: </Text>
                    {v?.requirements?.length || 0} items
                  </Text>
                </View>
              );
            })}
          </View>
        </ScrollView>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  content: { padding: 16, gap: 14, paddingBottom: 32 },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.navy900 },
  row: { gap: 8 },
  catBtn: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  catBtnActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  catText: { fontSize: 12, fontWeight: '700', color: COLORS.slate700 },
  pillBox: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  countryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  countryPillActive: { borderColor: COLORS.sky600, backgroundColor: COLORS.sky50 },
  pillText: { fontSize: 12, fontWeight: '600', color: COLORS.slate700 },
  table: { flexDirection: 'row', gap: 12 },
  colCard: {
    width: 230,
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
    gap: 8,
  },
  colHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate100,
    paddingBottom: 8,
  },
  colName: { fontSize: 15, fontWeight: '800', color: COLORS.navy900 },
  colRow: { fontSize: 12, color: COLORS.slate700, lineHeight: 17 },
  bold: { fontWeight: '700', color: COLORS.navy900 },
});
