import { Ionicons } from '@expo/vector-icons';
import { NativeStackNavigationProp, NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { fetchServiceDetail, type ServiceDetail as ServiceDetailData } from '../api/catalog';
import { resolveMediaUrl } from '../config/api';
import { RootStackParamList } from '../navigation/types';
import { formatRupeeInr, parseRupeesToNumber } from '../utils/price';

type Props = NativeStackScreenProps<RootStackParamList, 'ServiceDetail'>;
type ServiceNav = NativeStackNavigationProp<RootStackParamList>;

const HIGHLIGHT_ICONS: (keyof typeof Ionicons.glyphMap)[] = [
  'sparkles-outline',
  'leaf-outline',
  'shield-checkmark-outline',
];

type LoadedProps = {
  data: ServiceDetailData;
  navigation: ServiceNav;
};

function ServiceDetailLoaded({ data, navigation }: LoadedProps) {
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  const addonTotal = useMemo(() => {
    return selectedAddonIds.reduce((sum, id) => {
      const a = data.addons.find((x) => x.id === id);
      return sum + (a ? parseRupeesToNumber(a.price) : 0);
    }, 0);
  }, [data.addons, selectedAddonIds]);

  const grandTotal = data.price + addonTotal;

  const toggleAddon = useCallback((id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }, []);

  const heroUri = resolveMediaUrl(data.imageUrls?.[0]);
  const highlights = data.scopeItems.slice(0, 3).map((title, i) => ({
    icon: HIGHLIGHT_ICONS[i % HIGHLIGHT_ICONS.length],
    title,
    body: 'Included in this service package.',
  }));

  return (
    <View style={styles.loadedBody}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 150 }}>
        <View style={styles.main}>
          <View style={styles.heroWrap}>
            {heroUri ? (
              <Image source={{ uri: heroUri }} style={styles.hero} />
            ) : (
              <Image source={require('../../assets/splash-icon.png')} style={styles.hero} />
            )}
            <View style={styles.heroBadges}>
              <View style={styles.proBadge}>
                <Ionicons name="sparkles" size={12} color="#0057D2" />
                <Text style={styles.proBadgeText}>Professional Grade</Text>
              </View>
              <View style={styles.verifiedBadge}>
                <Ionicons name="shield-checkmark" size={12} color="#00603E" />
                <Text style={styles.verifiedBadgeText}>Verified Professionals</Text>
              </View>
            </View>
          </View>

          <Text style={styles.title}>{data.title}</Text>
          <View style={styles.ratingChip}>
            <Ionicons name="star" size={12} color="#EAB308" />
            <Text style={styles.ratingText}>4.8</Text>
            <Text style={styles.ratingSub}>reviews</Text>
          </View>
          <Text style={styles.subLine}>{data.category}</Text>
          <Text style={styles.desc}>{data.description}</Text>

          <View style={styles.warnBox}>
            <Ionicons name="alert-circle-outline" size={16} color="#AC3434" />
            <Text style={styles.warnText}>High demand — book your slot</Text>
          </View>

          <View style={styles.priceRow}>
            <View>
              <Text style={styles.priceLabel}>Starting from</Text>
              <Text style={styles.price}>₹{data.price.toLocaleString('en-IN')}</Text>
            </View>
            <View style={styles.priceDivider} />
            <View style={styles.timeWrap}>
              <Ionicons name="time-outline" size={18} color="#006D47" />
              <Text style={styles.time}>{data.durationLabel}</Text>
            </View>
          </View>
        </View>

        {highlights.length > 0 ? (
          <View style={styles.highlightsSection}>
            {highlights.map((item, i) => (
              <View key={item.title} style={[styles.highlightCard, i > 0 && { marginTop: 16 }]}>
                <View
                  style={[
                    styles.highlightIcon,
                    i === 1 ? styles.green : i === 2 ? styles.blue : styles.blueSoft,
                  ]}
                >
                  <Ionicons
                    name={item.icon}
                    size={20}
                    color={i === 1 ? '#006D47' : i === 2 ? '#006499' : '#0057D2'}
                  />
                </View>
                <Text style={styles.highlightTitle}>{item.title}</Text>
                <Text style={styles.highlightBody}>{item.body}</Text>
              </View>
            ))}
          </View>
        ) : null}

        <View style={styles.checkSection}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionHeadText}>What&apos;s Included</Text>
          </View>
          {data.scopeItems.map((line, idx) => (
            <View style={styles.itemRow} key={`${idx}-${line}`}>
              <Ionicons name="checkmark-circle" size={20} color="#006D47" style={{ marginTop: 4 }} />
              <View style={{ flex: 1 }}>
                <Text style={styles.itemTitle}>{line}</Text>
              </View>
            </View>
          ))}
        </View>

        {data.addons.length > 0 ? (
          <View style={styles.addonsSection}>
            <View style={[styles.sectionHead, { borderLeftColor: '#006499' }]}>
              <Text style={styles.sectionHeadText}>Enhance your service</Text>
            </View>
            {data.addons.map((a, idx) => {
              const selected = selectedAddonIds.includes(a.id);
              return (
                <View key={a.id} style={[styles.addonCard, idx > 0 && { marginTop: 16 }]}>
                  <View style={styles.addonLeft}>
                    <Image source={require('../../assets/icon.png')} style={styles.addonImage} />
                    <View style={{ flex: 1 }}>
                      <Text style={styles.addonTitle}>{a.name}</Text>
                      <Text style={styles.addonPrice}>
                        {String(a.price).includes('₹') ? a.price : `₹${a.price}`}
                      </Text>
                    </View>
                  </View>
                  <Pressable
                    style={[styles.addBtn, selected && styles.addBtnSelected]}
                    onPress={() => toggleAddon(a.id)}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                  >
                    {selected ? (
                      <>
                        <Ionicons name="checkmark-circle" size={16} color="#00603E" />
                        <Text style={styles.addBtnTextSelected}>Added</Text>
                      </>
                    ) : (
                      <Text style={styles.addBtnText}>Add</Text>
                    )}
                  </Pressable>
                </View>
              );
            })}
          </View>
        ) : null}

        <View style={styles.trustCard}>
          <Ionicons name="shield" size={28} color="#0057D2" />
          <Text style={styles.trustTitle}>CleanSwift Trust Guarantee</Text>
          <Text style={styles.trustBody}>
            We protect every service with quality assurance, vetted experts, and safe products.
          </Text>
        </View>
      </ScrollView>

      <View style={styles.ctaDock}>
        <Pressable
          style={styles.ctaButton}
          onPress={() =>
            navigation.navigate('Booking', {
              serviceSlug: data.slug,
              serviceTitle: data.title,
              basePrice: data.price,
              totalPrice: grandTotal,
              selectedAddonIds,
            })
          }
        >
          <View style={styles.ctaRow}>
            <Text style={styles.ctaText}>Book Now</Text>
            <Text style={styles.ctaDot}>•</Text>
            <Text style={styles.ctaText}>{formatRupeeInr(grandTotal)}</Text>
          </View>
        </Pressable>
        <Text style={styles.ctaSub}>Your slot will be reserved for 10 minutes</Text>
      </View>
    </View>
  );
}

export function ServiceDetailScreen({ navigation, route }: Props) {
  const slug = route.params?.slug;
  const [data, setData] = useState<ServiceDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) {
      setLoading(false);
      setErr('missing');
      return;
    }
    let cancelled = false;
    (async () => {
      setLoading(true);
      setErr(null);
      try {
        const d = await fetchServiceDetail(slug);
        if (!cancelled) setData(d);
      } catch (e) {
        if (!cancelled) setErr(e instanceof Error ? e.message : 'Failed to load');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!slug) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={16} color="#64748B" />
          </Pressable>
          <Text style={styles.headerTitle}>CleanSwift</Text>
        </View>
        <View style={styles.centerMsg}>
          <Text style={styles.centerMsgText}>Home se koi service select karein.</Text>
          <Pressable style={styles.centerBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.centerBtnText}>Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={16} color="#64748B" />
          </Pressable>
          <Text style={styles.headerTitle}>CleanSwift</Text>
        </View>
        <View style={styles.centerMsg}>
          <ActivityIndicator size="large" color="#0057D2" />
        </View>
      </SafeAreaView>
    );
  }

  if (err || !data) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={16} color="#64748B" />
          </Pressable>
          <Text style={styles.headerTitle}>CleanSwift</Text>
        </View>
        <View style={styles.centerMsg}>
          <Text style={styles.centerMsgText}>{err === 'missing' ? 'Invalid link.' : err || 'Not found'}</Text>
          <Pressable style={styles.centerBtn} onPress={() => navigation.goBack()}>
            <Text style={styles.centerBtnText}>Back</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={16} color="#64748B" />
          </Pressable>
          <Text style={styles.headerTitle}>CleanSwift</Text>
        </View>
        <View style={styles.headerRight}>
          <Pressable style={styles.iconBtn}>
            <Ionicons name="share-social-outline" size={18} color="#64748B" />
          </Pressable>
          <Pressable style={styles.iconBtn}>
            <Ionicons name="heart-outline" size={18} color="#64748B" />
          </Pressable>
        </View>
      </View>

      <ServiceDetailLoaded data={data} navigation={navigation} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  loadedBody: { flex: 1 },
  centerMsg: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24, gap: 16 },
  centerMsgText: { color: '#586161', fontSize: 16, textAlign: 'center' },
  centerBtn: {
    backgroundColor: '#0057D2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  centerBtnText: { color: '#fff', fontWeight: '700' },
  header: {
    height: 69,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#1D4ED8', fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  main: { paddingHorizontal: 24, paddingTop: 24 },
  heroWrap: { height: 300, borderRadius: 16, overflow: 'hidden', backgroundColor: '#fff' },
  hero: { width: '100%', height: '100%' },
  heroBadges: { position: 'absolute', left: 24, bottom: 24, gap: 8 },
  proBadge: {
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  proBadgeText: { color: '#2C3435', fontSize: 12, fontWeight: '700' },
  verifiedBadge: {
    backgroundColor: '#7EFDBE',
    borderRadius: 9999,
    paddingHorizontal: 16,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  verifiedBadgeText: { color: '#00603E', fontSize: 12, fontWeight: '700' },
  title: { marginTop: 24, color: '#2C3435', fontSize: 44, lineHeight: 45, fontWeight: '800', letterSpacing: -0.9 },
  ratingChip: {
    marginTop: 8,
    backgroundColor: '#E9EFEF',
    borderRadius: 16,
    paddingHorizontal: 8,
    height: 24,
    alignItems: 'center',
    alignSelf: 'flex-start',
    flexDirection: 'row',
    gap: 4,
  },
  ratingText: { color: '#2C3435', fontSize: 14, fontWeight: '500' },
  ratingSub: { color: '#586161', fontSize: 12, fontWeight: '500' },
  subLine: { marginTop: 12, color: '#586161', fontSize: 14, fontWeight: '500' },
  desc: { marginTop: 24, color: '#586161', fontSize: 18, lineHeight: 29 },
  warnBox: {
    marginTop: 20,
    height: 46,
    borderRadius: 48,
    backgroundColor: 'rgba(245,105,101,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(245,105,101,0.2)',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  warnText: { color: '#AC3434', fontSize: 14, fontWeight: '700' },
  priceRow: { marginTop: 18, height: 52, flexDirection: 'row', alignItems: 'center', gap: 16 },
  priceLabel: { color: '#747C7D', fontSize: 12, fontWeight: '700', letterSpacing: 0.6, textTransform: 'uppercase' },
  price: { color: '#2C3435', fontSize: 30, fontWeight: '800' },
  priceDivider: { width: 1, height: 40, backgroundColor: '#DCE4E5' },
  timeWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  time: { color: '#006D47', fontSize: 16, fontWeight: '600' },
  highlightsSection: { marginTop: 48, backgroundColor: '#F0F4F4', paddingHorizontal: 24, paddingVertical: 48 },
  highlightCard: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 32,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  highlightIcon: { width: 48, height: 48, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  blueSoft: { backgroundColor: '#A9C0FF' },
  green: { backgroundColor: '#7EFDBE' },
  blue: { backgroundColor: '#73BFFF' },
  highlightTitle: { marginTop: 16, color: '#2C3435', fontSize: 20, fontWeight: '700' },
  highlightBody: { marginTop: 10, color: '#586161', fontSize: 14, lineHeight: 23 },
  checkSection: { paddingHorizontal: 24, paddingTop: 24 },
  sectionHead: { borderLeftWidth: 4, borderLeftColor: '#0057D2', paddingLeft: 16, marginBottom: 24 },
  sectionHeadText: { color: '#2C3435', fontSize: 24, fontWeight: '700' },
  itemRow: { flexDirection: 'row', gap: 16, marginBottom: 24 },
  itemTitle: { color: '#2C3435', fontSize: 16, fontWeight: '600' },
  itemSub: { color: '#586161', fontSize: 14, marginTop: 2 },
  addonsSection: { paddingHorizontal: 24, paddingTop: 24 },
  addonCard: {
    minHeight: 96,
    borderRadius: 48,
    backgroundColor: '#F0F4F4',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  addonLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1, marginRight: 10 },
  addonImage: { width: 64, height: 64, borderRadius: 16 },
  addonTitle: { color: '#2C3435', fontSize: 16, fontWeight: '700', lineHeight: 24 },
  addonPrice: { color: '#0057D2', fontSize: 16, fontWeight: '700', lineHeight: 24 },
  addBtn: {
    minWidth: 88,
    height: 38,
    paddingHorizontal: 12,
    borderRadius: 9999,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,87,210,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  addBtnSelected: {
    backgroundColor: 'rgba(126,253,190,0.35)',
    borderColor: 'rgba(0,109,71,0.35)',
  },
  addBtnText: { color: '#0057D2', fontSize: 14, fontWeight: '700' },
  addBtnTextSelected: { color: '#00603E', fontSize: 13, fontWeight: '800' },
  trustCard: {
    marginTop: 24,
    marginHorizontal: 24,
    minHeight: 208,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,87,210,0.1)',
    backgroundColor: 'rgba(169,192,255,0.1)',
    padding: 32,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  trustTitle: { color: '#2C3435', fontSize: 18, fontWeight: '700', textAlign: 'center' },
  trustBody: { color: '#586161', fontSize: 14, lineHeight: 20, textAlign: 'center' },
  ctaDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    height: 124,
    backgroundColor: 'rgba(255,255,255,0.9)',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: 24,
    paddingTop: 12,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -8 },
    shadowOpacity: 0.12,
    shadowRadius: 30,
    elevation: 12,
  },
  ctaButton: {
    width: '100%',
    height: 60,
    borderRadius: 48,
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
    shadowColor: '#0057D2',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.25,
    shadowRadius: 15,
    elevation: 8,
  },
  ctaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: '100%',
  },
  ctaText: {
    color: '#F9F8FF',
    fontSize: 18,
    fontWeight: '700',
    lineHeight: 22,
    textAlignVertical: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  ctaDot: {
    color: '#F9F8FF',
    fontSize: 16,
    fontWeight: '700',
    opacity: 0.35,
    lineHeight: 22,
    marginTop: 1,
    textAlignVertical: 'center',
    ...(Platform.OS === 'android' ? { includeFontPadding: false } : null),
  },
  ctaSub: {
    marginTop: 8,
    color: '#586161',
    fontSize: 10,
    fontWeight: '500',
    textTransform: 'uppercase',
    letterSpacing: -0.25,
  },
});
