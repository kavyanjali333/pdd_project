import React, { useEffect, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import api, { getApiErrorMessage } from '../services/api';
import { COLORS } from '../theme/colors';
import CountryFlagBadge from '../components/CountryFlagBadge';
import { EmptyState, LoadingView } from '../components/StateViews';

const REGIONS = ['All', 'North America', 'Europe', 'Asia', 'Middle East', 'Oceania'];
const CATEGORIES = ['All', 'Tourist', 'Student', 'Business', 'Work'];

export default function CountriesScreen({ navigation, route }) {
  const [search, setSearch] = useState(route?.params?.initialSearch || '');
  const [region, setRegion] = useState('All');
  const [category, setCategory] = useState(route?.params?.initialCategory || 'All');
  const [countries, setCountries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [compareSlugs, setCompareSlugs] = useState([]);

  useEffect(() => {
    if (route?.params?.initialSearch !== undefined) setSearch(route.params.initialSearch);
    if (route?.params?.initialCategory !== undefined) setCategory(route.params.initialCategory);
  }, [route?.params?.initialSearch, route?.params?.initialCategory]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (region !== 'All') params.set('region', region);
    if (category !== 'All') params.set('category', category);

    api
      .get(`/countries?${params.toString()}`)
      .then((res) => {
        if (active) setCountries(res.data.countries || []);
      })
      .catch((err) => {
        if (active) setError(getApiErrorMessage(err, 'Unable to load countries.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [search, region, category]);

  const toggleCompare = (slug) => {
    setCompareSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : prev.length < 4 ? [...prev, slug] : prev
    );
  };

  return (
    <View style={styles.screen}>
      {/* Search + Filters */}
      <View style={styles.filterBox}>
        <View style={styles.searchRow}>
          <Ionicons name="search" size={18} color={COLORS.slate400} />
          <TextInput
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search country, capital, or region..."
            placeholderTextColor={COLORS.slate400}
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={18} color={COLORS.slate400} />
            </TouchableOpacity>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {REGIONS.map((r) => (
            <TouchableOpacity
              key={r}
              style={[styles.chip, region === r && styles.chipActive]}
              onPress={() => setRegion(r)}
            >
              <Text style={[styles.chipText, region === r && styles.chipTextActive]}>{r}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
          {CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat}
              style={[styles.chip, category === cat && styles.chipSky]}
              onPress={() => setCategory(cat)}
            >
              <Text style={[styles.chipText, category === cat && styles.chipTextActive]}>
                {cat === 'All' ? 'All Visas' : cat}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {compareSlugs.length > 0 && (
        <TouchableOpacity
          style={styles.compareBanner}
          onPress={() => navigation.navigate('Compare', { slugs: compareSlugs })}
        >
          <Ionicons name="git-compare-outline" size={18} color={COLORS.white} />
          <Text style={styles.compareBannerText}>
            Compare {compareSlugs.length} Selected Countries
          </Text>
          <Ionicons name="arrow-forward" size={16} color={COLORS.white} />
        </TouchableOpacity>
      )}

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : null}

      {loading ? (
        <LoadingView label="Searching destinations..." />
      ) : countries.length === 0 ? (
        <View style={{ padding: 16 }}>
          <EmptyState
            icon="globe-outline"
            title="No matching destinations"
            description="Try clearing your search or selecting another region/visa category."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setRegion('All');
              setCategory('All');
            }}
          />
        </View>
      ) : (
        <FlatList
          data={countries}
          keyExtractor={(item) => item._id}
          contentContainerStyle={styles.listContent}
          renderItem={({ item }) => {
            const isSelected = compareSlugs.includes(item.slug);
            return (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <CountryFlagBadge isoCode={item.isoCode} size={46} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.cardTitle}>{item.name}</Text>
                    <Text style={styles.cardSub}>
                      {item.region} • {item.capital}
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={[styles.cmpBtn, isSelected && styles.cmpBtnActive]}
                    onPress={() => toggleCompare(item.slug)}
                  >
                    <Text style={[styles.cmpBtnText, isSelected && { color: COLORS.white }]}>
                      {isSelected ? 'Added' : '+ Compare'}
                    </Text>
                  </TouchableOpacity>
                </View>

                <Text style={styles.cardDesc} numberOfLines={2}>
                  {item.description}
                </Text>

                <View style={styles.cardFooter}>
                  <View>
                    <Text style={styles.metaLabel}>Est. Govt Fee From</Text>
                    <Text style={styles.metaVal}>${item.startingFeeUsd} USD</Text>
                  </View>
                  <TouchableOpacity
                    style={styles.detailsBtn}
                    onPress={() =>
                      navigation.navigate('VisaDetails', { slug: item.slug, name: item.name })
                    }
                  >
                    <Text style={styles.detailsBtnText}>View Details</Text>
                    <Ionicons name="arrow-forward" size={14} color={COLORS.white} />
                  </TouchableOpacity>
                </View>
              </View>
            );
          }}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: COLORS.slate50 },
  filterBox: {
    backgroundColor: COLORS.white,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.slate200,
    padding: 12,
    gap: 8,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.slate50,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 12,
    paddingHorizontal: 10,
    gap: 8,
  },
  searchInput: { flex: 1, paddingVertical: 8, fontSize: 13, color: COLORS.navy900 },
  chipsRow: { gap: 6, paddingVertical: 2 },
  chip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    backgroundColor: COLORS.white,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipActive: { backgroundColor: COLORS.navy900, borderColor: COLORS.navy900 },
  chipSky: { backgroundColor: COLORS.sky600, borderColor: COLORS.sky600 },
  chipText: { fontSize: 12, fontWeight: '600', color: COLORS.slate700 },
  chipTextActive: { color: COLORS.white },
  compareBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: COLORS.sky600,
    paddingVertical: 10,
  },
  compareBannerText: { color: COLORS.white, fontSize: 13, fontWeight: '700' },
  errorBox: { margin: 12, padding: 12, borderRadius: 12, backgroundColor: COLORS.rose50 },
  errorText: { color: COLORS.rose700, fontSize: 13 },
  listContent: { padding: 14, gap: 12, paddingBottom: 28 },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.slate200,
    padding: 14,
    gap: 10,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: COLORS.navy900 },
  cardSub: { fontSize: 12, color: COLORS.slate500 },
  cmpBtn: {
    borderWidth: 1,
    borderColor: COLORS.slate200,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  cmpBtnActive: { backgroundColor: COLORS.sky600, borderColor: COLORS.sky600 },
  cmpBtnText: { fontSize: 11, fontWeight: '700', color: COLORS.slate700 },
  cardDesc: { fontSize: 13, color: COLORS.slate700, lineHeight: 18 },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: COLORS.slate100,
    paddingTop: 10,
  },
  metaLabel: { fontSize: 11, color: COLORS.slate400 },
  metaVal: { fontSize: 14, fontWeight: '800', color: COLORS.navy900 },
  detailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: COLORS.navy900,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  detailsBtnText: { color: COLORS.white, fontSize: 12, fontWeight: '700' },
});
