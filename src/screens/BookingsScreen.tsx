import { Ionicons } from '@expo/vector-icons';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchMyBookings, type BookingCleanerSummary, type BookingRecord } from '../api/booking';
import { fetchCatalogServices, type CatalogService } from '../api/catalog';
import { RootStackParamList, TabParamList } from '../navigation/types';
import { getSession } from '../store/session';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { formatBookingDateShort } from '../utils/bookingDates';
import { formatRupeeInr } from '../utils/price';

type BookingsNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Bookings'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function isActiveBooking(b: BookingRecord): boolean {
  return b.status === 'pending' || b.status === 'assigned' || b.status === 'in_progress';
}

function isPastBooking(b: BookingRecord): boolean {
  return b.status === 'completed' || b.status === 'cancelled';
}

function getCleaner(b: BookingRecord): BookingCleanerSummary | null {
  const c = b.cleanerId;
  if (c && typeof c === 'object' && 'name' in c) return c;
  return null;
}

function findSlugForServiceTitle(list: CatalogService[], title: string): string | undefined {
  const t = title.trim().toLowerCase();
  return list.find((s) => s.name.trim().toLowerCase() === t)?.slug;
}

function bookingDateMetaLines(isoDate: string): string[] {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return [isoDate, ''];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const cmp = new Date(d);
  cmp.setHours(0, 0, 0, 0);
  const dayNum = d.getDate();
  const monthShort = d.toLocaleDateString('en-IN', { month: 'short' });
  if (cmp.getTime() === today.getTime()) {
    return [`Today, ${dayNum}`, monthShort];
  }
  const weekday = d.toLocaleDateString('en-IN', { weekday: 'short' });
  return [`${weekday}, ${dayNum}`, monthShort];
}

function activeStatusLabel(status: string): { text: string; ongoing: boolean } {
  if (status === 'in_progress') return { text: 'ONGOING', ongoing: true };
  return { text: 'CONFIRMED', ongoing: false };
}

export function BookingsScreen() {
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const navigation = useNavigation<BookingsNav>();
  const insets = useSafeAreaInsets();
  const { locationLabel } = useCurrentLocation();

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [services, setServices] = useState<CatalogService[]>([]);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const hasFetchedOnce = useRef(false);

  const load = useCallback(async (opts?: { silent?: boolean }) => {
    setErr(null);
    const silent = opts?.silent ?? false;
    if (!silent) setLoading(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setLoggedIn(false);
        setBookings([]);
        setServices([]);
        return;
      }
      setLoggedIn(true);
      const [bookRes, catRes] = await Promise.all([
        fetchMyBookings(session.token),
        fetchCatalogServices().catch(() => ({ services: [] as CatalogService[] })),
      ]);
      setBookings(bookRes.bookings);
      setServices(catRes.services ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load bookings');
      setBookings([]);
    } finally {
      if (!silent) setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      const silent = hasFetchedOnce.current;
      hasFetchedOnce.current = true;
      void load({ silent });
    }, [load])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load({ silent: true });
  }, [load]);

  const { activeList, pastList } = useMemo(() => {
    const active = bookings.filter(isActiveBooking);
    const past = bookings.filter(isPastBooking);
    return { activeList: active, pastList: past };
  }, [bookings]);

  const scrollBottomPad = Math.max(24, 12 + insets.bottom);

  const openConfirmation = (b: BookingRecord) => {
    navigation.navigate('Confirmation', { booking: b });
  };

  const openBookingPrefill = (b: BookingRecord) => {
    const slug = findSlugForServiceTitle(services, b.service);
    navigation.navigate('Booking', {
      ...(slug ? { serviceSlug: slug } : {}),
      serviceTitle: b.service,
      basePrice: b.price,
      totalPrice: b.price,
    });
  };

  const openServiceDetail = (b: BookingRecord) => {
    const slug = findSlugForServiceTitle(services, b.service);
    if (slug) navigation.navigate('ServiceDetail', { slug });
  };

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.locationWrap}>
          <Ionicons name="location-outline" size={16} color="#0057D2" />
          <View style={{ flexShrink: 1 }}>
            <Text style={styles.locationLabel}>YOUR LOCATION</Text>
            <View style={styles.locationRow}>
              <Text style={styles.locationValue} numberOfLines={1}>
                {locationLabel}
              </Text>
              <Ionicons name="chevron-down" size={12} color="#2C3435" />
            </View>
          </View>
        </View>
        <View style={styles.headerRight}>
          <Pressable style={styles.iconBtn}>
            <Ionicons name="search-outline" size={18} color="#64748B" />
          </Pressable>
          <View style={styles.avatarRing}>
            <Image source={require('../../assets/icon.png')} style={styles.avatar} />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: scrollBottomPad }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.segment}>
          <Pressable
            style={[styles.segmentBtn, tab === 'active' && styles.segmentBtnActive]}
            onPress={() => setTab('active')}
          >
            <Text style={[styles.segmentText, tab === 'active' && styles.segmentTextActive]}>Active</Text>
          </Pressable>
          <Pressable
            style={[styles.segmentBtn, tab === 'past' && styles.segmentBtnActive]}
            onPress={() => setTab('past')}
          >
            <Text style={[styles.segmentText, tab === 'past' && styles.segmentTextActive]}>Past</Text>
          </Pressable>
        </View>

        {!loggedIn && !loading ? (
          <View style={styles.emptyWrap}>
            <Text style={styles.emptyTitle}>Sign in to see bookings</Text>
            <Text style={styles.emptySub}>Your active and past services will show up here.</Text>
            <Pressable style={styles.loginCta} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginCtaText}>Log in</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && loggedIn ? <ActivityIndicator style={styles.spinner} color="#0057D2" /> : null}
        {err ? <Text style={styles.errText}>{err}</Text> : null}

        {loggedIn && !loading && tab === 'active' ? (
          <>
            <View style={styles.sectionHead}>
              <Text style={styles.sectionTitle}>Active Bookings</Text>
              <Text style={styles.total}>{activeList.length} TOTAL</Text>
            </View>

            {activeList.length === 0 ? (
              <Text style={styles.emptyHint}>No active bookings. Book a service from Home.</Text>
            ) : (
              activeList.map((b) => {
                const cleaner = getCleaner(b);
                const { text: statusText, ongoing } = activeStatusLabel(b.status);
                const [d1, d2] = bookingDateMetaLines(b.date);
                const timeNorm = b.time?.replace(/\s+/g, ' ').trim() || '—';

                if (ongoing) {
                  return (
                    <View key={b._id} style={styles.ongoingCard}>
                      <View style={styles.cardGlow} />
                      <View style={styles.bookingTop}>
                        <View style={{ flex: 1, marginRight: 8 }}>
                          <View style={styles.statusRow}>
                            <View style={styles.dot} />
                            <Text style={styles.ongoing}>{statusText}</Text>
                          </View>
                          <Text style={styles.bookingTitle} numberOfLines={2}>
                            {b.service}
                          </Text>
                        </View>
                        <View>
                          <Text style={styles.price}>{formatRupeeInr(b.price)}</Text>
                          <Text style={styles.taxText}>Incl. taxes</Text>
                        </View>
                      </View>

                      <View style={styles.metaRow}>
                        <View style={styles.metaCard}>
                          <Ionicons name="calendar-outline" size={15} color="#0057D2" />
                          <View>
                            <Text style={styles.metaLabel}>DATE</Text>
                            <Text style={styles.metaValue}>
                              {d1}
                              {d2 ? `\n${d2}` : ''}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.metaCard}>
                          <Ionicons name="time-outline" size={16} color="#0057D2" />
                          <View>
                            <Text style={styles.metaLabel}>TIME</Text>
                            <Text style={styles.metaValue}>{timeNorm}</Text>
                          </View>
                        </View>
                      </View>

                      <View style={styles.trackRow}>
                        <View style={styles.partnerRow}>
                          <Image source={require('../../assets/icon.png')} style={styles.partnerAvatar} />
                          <Text style={styles.partnerText} numberOfLines={1}>
                            {cleaner ? `${cleaner.name} — on the way` : 'Professional assigned'}
                          </Text>
                        </View>
                        <Pressable
                          style={styles.trackBtn}
                          onPress={() => navigation.navigate('LiveTracking', { bookingId: b._id })}
                        >
                          <Text style={styles.trackText}>Track</Text>
                          <Ionicons name="chevron-forward" size={10} color="#0057D2" />
                        </Pressable>
                      </View>
                    </View>
                  );
                }

                const detailSlug = findSlugForServiceTitle(services, b.service);
                return (
                  <View key={b._id} style={styles.confirmedCard}>
                    <View style={styles.bookingTop}>
                      <View style={{ flex: 1, marginRight: 8 }}>
                        <Text style={styles.confirmedText}>{statusText}</Text>
                        <Text style={styles.bookingTitle} numberOfLines={2}>
                          {b.service}
                        </Text>
                      </View>
                      <Text style={styles.price}>{formatRupeeInr(b.price)}</Text>
                    </View>
                    <View style={styles.simpleMeta}>
                      <View style={styles.simpleMetaItem}>
                        <Ionicons name="calendar-outline" size={14} color="#747C7D" />
                        <Text style={styles.simpleMetaText}>{formatBookingDateShort(b.date)}</Text>
                      </View>
                      <View style={styles.simpleMetaItem}>
                        <Ionicons name="time-outline" size={14} color="#747C7D" />
                        <Text style={styles.simpleMetaText}>{timeNorm}</Text>
                      </View>
                    </View>
                    <View style={styles.actions}>
                      <Pressable style={styles.ghostBtn} onPress={() => openConfirmation(b)}>
                        <Text style={styles.ghostText}>Status</Text>
                      </Pressable>
                      <Pressable style={styles.ghostBtn} onPress={() => navigation.navigate('BookingChat', { bookingId: b._id })}>
                        <Text style={styles.ghostText}>Chat</Text>
                      </Pressable>
                      <Pressable
                        style={[styles.primaryBtn, !detailSlug && styles.primaryBtnDisabled]}
                        disabled={!detailSlug}
                        onPress={() => openServiceDetail(b)}
                      >
                        <Text style={styles.primaryText}>Details</Text>
                      </Pressable>
                    </View>
                  </View>
                );
              })
            )}
          </>
        ) : null}

        {loggedIn && !loading && tab === 'past' ? (
          <View style={styles.pastSection}>
            <Text style={styles.sectionTitle}>Past Services</Text>
            {pastList.length === 0 ? (
              <Text style={styles.emptyHint}>No completed services yet.</Text>
            ) : (
              pastList.map((b) => (
                <View key={b._id} style={styles.pastCard}>
                  <View style={styles.pastLeft}>
                    <View style={styles.pastIcon}>
                      <Ionicons name="checkmark-done-outline" size={22} color="#004CB9" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.pastTitle} numberOfLines={2}>
                        {b.service}
                      </Text>
                      <Text style={styles.pastSub}>
                        {formatBookingDateShort(b.date)} • {b.status === 'cancelled' ? 'Cancelled' : 'Completed'}
                      </Text>
                    </View>
                  </View>
                  <View style={styles.pastActions}>
                    <Pressable style={styles.rebookBtn} onPress={() => openBookingPrefill(b)}>
                      <Text style={styles.rebookText}>Rebook</Text>
                    </Pressable>
                    {b.status === 'completed' && (b.ratingStars == null || b.ratingStars === undefined) ? (
                      <Pressable
                        style={styles.rateBtn}
                        onPress={() => navigation.navigate('RateBooking', { bookingId: b._id })}
                      >
                        <Text style={styles.rateBtnText}>Rate</Text>
                      </Pressable>
                    ) : null}
                  </View>
                </View>
              ))
            )}
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: {
    height: 73,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9EFEF',
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  locationWrap: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, marginRight: 12 },
  locationLabel: { color: '#747C7D', fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationValue: { color: '#2C3435', fontSize: 14, fontWeight: '700', flexShrink: 1 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#A9C0FF', alignItems: 'center', justifyContent: 'center' },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  content: { paddingHorizontal: 24, paddingTop: 24, gap: 24 },
  spinner: { marginVertical: 24 },
  errText: { color: '#AC3434', fontSize: 14 },
  emptyWrap: { paddingVertical: 24, gap: 8, alignItems: 'flex-start' },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#2C3435' },
  emptySub: { fontSize: 14, color: '#586161', lineHeight: 20 },
  emptyHint: { fontSize: 14, color: '#586161', lineHeight: 20 },
  loginCta: {
    marginTop: 12,
    backgroundColor: '#0057D2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 9999,
  },
  loginCtaText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  segment: { height: 48, borderRadius: 9999, backgroundColor: '#F0F4F4', padding: 4, flexDirection: 'row', gap: 8 },
  segmentBtn: { flex: 1, borderRadius: 9999, alignItems: 'center', justifyContent: 'center' },
  segmentBtnActive: { backgroundColor: '#0057D2' },
  segmentText: { color: '#586161', fontSize: 14, fontWeight: '600' },
  segmentTextActive: { color: '#F9F8FF' },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline' },
  sectionTitle: { color: '#2C3435', fontSize: 24, fontWeight: '700', letterSpacing: -0.6 },
  total: { color: '#0057D2', fontSize: 12, fontWeight: '700', letterSpacing: 1.2, textTransform: 'uppercase' },
  ongoingCard: { borderRadius: 32, backgroundColor: '#FFFFFF', padding: 24, gap: 24, shadowColor: '#2C3435', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 32, elevation: 2, overflow: 'hidden' },
  cardGlow: { position: 'absolute', width: 128, height: 128, borderRadius: 64, right: -48, top: -48, backgroundColor: 'rgba(126,253,190,0.1)' },
  bookingTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#006D47' },
  ongoing: { color: '#006D47', fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  bookingTitle: { color: '#2C3435', fontSize: 20, fontWeight: '700', marginTop: 4 },
  price: { color: '#0057D2', fontSize: 18, fontWeight: '700', textAlign: 'right' },
  taxText: { color: '#586161', fontSize: 12, fontWeight: '500', textAlign: 'right' },
  metaRow: { flexDirection: 'row', gap: 12 },
  metaCard: { flex: 1, borderRadius: 16, backgroundColor: '#F0F4F4', padding: 12, flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  metaLabel: { color: '#586161', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  metaValue: { color: '#2C3435', fontSize: 14, fontWeight: '600', lineHeight: 20 },
  trackRow: { borderTopWidth: 1, borderTopColor: 'rgba(220,228,229,0.3)', paddingTop: 16, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  partnerRow: { flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, marginRight: 8 },
  partnerAvatar: { width: 32, height: 32, borderRadius: 16 },
  partnerText: { color: '#586161', fontSize: 14, fontWeight: '500', flex: 1 },
  trackBtn: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  trackText: { color: '#0057D2', fontSize: 14, fontWeight: '700' },
  confirmedCard: { borderRadius: 32, backgroundColor: '#FFFFFF', padding: 24, gap: 16, shadowColor: '#2C3435', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.06, shadowRadius: 32, elevation: 2 },
  confirmedText: { color: '#006499', fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  simpleMeta: { flexDirection: 'row', gap: 16, flexWrap: 'wrap' },
  simpleMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  simpleMetaText: { color: '#2C3435', fontSize: 14, fontWeight: '500' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  ghostBtn: { flexGrow: 1, minWidth: 96, height: 44, borderRadius: 48, backgroundColor: '#E3E9EA', alignItems: 'center', justifyContent: 'center' },
  ghostText: { color: '#2C3435', fontSize: 14, fontWeight: '700' },
  primaryBtn: { flexGrow: 1, minWidth: 120, height: 44, borderRadius: 48, backgroundColor: '#0057D2', alignItems: 'center', justifyContent: 'center', shadowColor: '#0057D2', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 15, elevation: 4 },
  primaryBtnDisabled: { opacity: 0.45 },
  primaryText: { color: '#F9F8FF', fontSize: 14, fontWeight: '700' },
  pastSection: { paddingTop: 0, gap: 16 },
  pastCard: {
    minHeight: 104,
    borderRadius: 32,
    padding: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(171,179,180,0.12)',
  },
  pastLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1, marginRight: 12 },
  pastIcon: { width: 56, height: 56, borderRadius: 16, backgroundColor: '#F0F4F4', alignItems: 'center', justifyContent: 'center' },
  pastTitle: { color: '#2C3435', fontSize: 16, fontWeight: '700', lineHeight: 24 },
  pastSub: { color: '#586161', fontSize: 12, fontWeight: '500', marginTop: 2 },
  pastActions: { alignItems: 'flex-end', gap: 8 },
  rebookBtn: { height: 34, paddingHorizontal: 16, borderRadius: 9999, borderWidth: 1, borderColor: 'rgba(0,87,210,0.2)', alignItems: 'center', justifyContent: 'center' },
  rebookText: { color: '#0057D2', fontSize: 12, fontWeight: '700' },
  rateBtn: { height: 34, paddingHorizontal: 16, borderRadius: 9999, backgroundColor: 'rgba(0,109,71,0.12)', alignItems: 'center', justifyContent: 'center' },
  rateBtnText: { color: '#006D47', fontSize: 12, fontWeight: '700' },
});
