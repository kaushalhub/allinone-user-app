import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useEffect, useRef } from 'react';
import { Animated, Image, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import type { BookingCleanerSummary, BookingRecord } from '../api/booking';
import { RootStackParamList } from '../navigation/types';
import { formatRupeeInr } from '../utils/price';

type Props = NativeStackScreenProps<RootStackParamList, 'Confirmation'>;

function shortBookingRef(id: string): string {
  const hex = id.replace(/[^a-f0-9]/gi, '');
  const tail = hex.slice(-6).toUpperCase();
  return tail || 'BOOKING';
}

function getCleaner(b: BookingRecord | undefined): BookingCleanerSummary | null {
  const c = b?.cleanerId;
  if (c && typeof c === 'object' && 'name' in c) return c;
  return null;
}

function formatAddressLine(addr: BookingRecord['address']): string {
  if (!addr) return '';
  const parts = [
    addr.line1,
    addr.line2,
    [addr.city, addr.state].filter(Boolean).join(', '),
    addr.pincode,
  ].filter((x) => x && String(x).trim());
  return parts.join(', ');
}

function formatScheduleDate(isoDate: string): string {
  const d = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(d.getTime())) return isoDate;
  return d.toLocaleDateString('en-IN', { weekday: 'short', month: 'short', day: 'numeric' });
}

function toRadians(v: number) {
  return (v * Math.PI) / 180;
}

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = toRadians(bLat - aLat);
  const dLng = toRadians(bLng - aLng);
  const aa =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(aLat)) * Math.cos(toRadians(bLat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(aa), Math.sqrt(1 - aa));
  return R * c;
}

function formatConfirmedTime(iso?: string): string {
  if (!iso) {
    return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

function RippleRing({ delay }: { delay: number }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.timing(anim, { toValue: 1, duration: 2200, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: 0, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim, delay]);

  const scale = anim.interpolate({ inputRange: [0, 1], outputRange: [0.75, 2.15] });
  const opacity = anim.interpolate({ inputRange: [0, 0.15, 1], outputRange: [0, 0.5, 0] });

  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.rippleRing, { transform: [{ scale }], opacity }]}
    />
  );
}

function AssigningCenterOrb() {
  const pulse = useRef(new Animated.Value(1)).current;
  const spin = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const p = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.07, duration: 850, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 850, useNativeDriver: true }),
      ])
    );
    const s = Animated.loop(
      Animated.timing(spin, { toValue: 1, duration: 2800, useNativeDriver: true })
    );
    p.start();
    s.start();
    return () => {
      p.stop();
      s.stop();
    };
  }, [pulse, spin]);

  const rotate = spin.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });

  return (
    <Animated.View style={[styles.assignOrbHost, { transform: [{ scale: pulse }] }]}>
      <View style={styles.assignOrbGlow} />
      <Animated.View style={[styles.assignOrbRotate, { transform: [{ rotate }] }]}>
        <Ionicons name="sync" size={22} color="#FFFFFF" />
      </Animated.View>
    </Animated.View>
  );
}

function SearchingDots() {
  const d0 = useRef(new Animated.Value(0)).current;
  const d1 = useRef(new Animated.Value(0)).current;
  const d2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const mk = (v: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(v, { toValue: 1, duration: 340, useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 340, useNativeDriver: true }),
        ])
      );
    const a0 = mk(d0, 0);
    const a1 = mk(d1, 150);
    const a2 = mk(d2, 300);
    a0.start();
    a1.start();
    a2.start();
    return () => {
      a0.stop();
      a1.stop();
      a2.stop();
    };
  }, [d0, d1, d2]);

  const dotAnim = (v: Animated.Value) => ({
    opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
    transform: [
      { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
      { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.25] }) },
    ],
  });

  return (
    <View style={styles.searchDotsRow}>
      <Animated.View style={[styles.searchDot, dotAnim(d0)]} />
      <Animated.View style={[styles.searchDot, dotAnim(d1)]} />
      <Animated.View style={[styles.searchDot, dotAnim(d2)]} />
    </View>
  );
}

function AssigningProfessionalBlock() {
  return (
    <>
      <View style={styles.assigningRadarHost}>
        <RippleRing delay={0} />
        <RippleRing delay={750} />
        <RippleRing delay={1500} />
        <AssigningCenterOrb />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cleanerName}>Assigning your professional</Text>
        <Text style={styles.assignSub}>
          Hang tight — we're matching you with the best available cleaner for this slot.
        </Text>
        <View style={styles.searchingLabelRow}>
          <Text style={styles.searchingLabel}>Searching nearby</Text>
          <SearchingDots />
        </View>
      </View>
    </>
  );
}

export function ConfirmationScreen({ navigation, route }: Props) {
  const booking = route.params?.booking;
  const cleaner = getCleaner(booking);

  const serviceTitle = booking?.service ?? 'Service';
  const idLine = booking
    ? `ID #${shortBookingRef(booking._id)} • ${serviceTitle.toUpperCase()}`
    : 'COMPLETE A BOOKING TO SEE DETAILS';

  const addressLine = formatAddressLine(booking?.address);
  const addr = booking?.address;
  const lat = typeof addr?.lat === 'number' ? addr.lat : null;
  const lng = typeof addr?.lng === 'number' ? addr.lng : null;
  const cLat = cleaner?.location?.lat;
  const cLng = cleaner?.location?.lng;

  let distanceKm: number | null = null;
  let etaMins: number | null = null;
  if (
    cleaner &&
    lat != null &&
    lng != null &&
    typeof cLat === 'number' &&
    typeof cLng === 'number'
  ) {
    distanceKm = haversineKm(cLat, cLng, lat, lng);
    etaMins = Math.max(12, Math.round((distanceKm / 22) * 60));
  }

  const paymentBlurb =
    booking?.paymentMode === 'online'
      ? 'Payment verified'
      : booking?.paymentMode === 'cod'
        ? 'Pay on delivery'
        : 'Booking confirmed';
  const confirmTime = formatConfirmedTime(booking?.createdAt);

  const scheduledDateLabel = booking?.date ? formatScheduleDate(booking.date) : '—';

  const isAssigned = Boolean(booking?.status === 'assigned' && cleaner);
  const step2Title = isAssigned
    ? `${cleaner!.name} is assigned`
    : 'Matching a professional';
  const step2Sub = isAssigned
    ? 'They will arrive at your address at the scheduled time.'
    : "We're finding the nearest available cleaner for your slot.";

  const step3Sub = booking
    ? `${serviceTitle} • ${scheduledDateLabel} at ${booking.time}`
    : 'Your service slot is saved.';

  const priceLine = booking ? formatRupeeInr(booking.price) : null;

  const openCall = () => {
    const phone = cleaner?.phone?.replace(/\s/g, '');
    if (!phone) return;
    void Linking.openURL(`tel:${phone}`);
  };

  const openSms = () => {
    const phone = cleaner?.phone?.replace(/\s/g, '');
    if (!phone) return;
    void Linking.openURL(`sms:${phone}`);
  };

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.brandWrap}>
          <Ionicons name="location-outline" size={16} color="#1D4ED8" />
          <Text style={styles.brandText}>CleanSwift</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.safetyPill}>
            <Ionicons name="shield-outline" size={10} color="#AC3434" />
            <Text style={styles.safetyText}>SAFETY</Text>
          </View>
          <Pressable style={styles.iconBtn}>
            <Ionicons name="search-outline" size={18} color="#64748B" />
          </Pressable>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.successCard}>
          <View style={styles.successGlow} />
          <View style={styles.ok}>
            <Ionicons name="checkmark" size={24} color="#006D47" />
          </View>
          <Text style={styles.successTitle}>Booking Confirmed!</Text>
          <Text style={styles.id} numberOfLines={3}>
            {idLine}
          </Text>
          {priceLine ? <Text style={styles.priceHint}>{priceLine} total</Text> : null}
        </View>

        <Pressable
          style={styles.mapCard}
          disabled={!booking?._id}
          onPress={() => {
            if (booking?._id) navigation.navigate('LiveTracking', { bookingId: booking._id });
          }}
        >
          <Image source={require('../../assets/splash-icon.png')} style={styles.mapImage} />
          <View style={styles.mapControls}>
            <Pressable style={styles.mapControlBtn}>
              <Ionicons name="locate-outline" size={20} color="#2C3435" />
            </Pressable>
            <Pressable style={styles.mapControlBtn}>
              <Ionicons name="layers-outline" size={18} color="#2C3435" />
            </Pressable>
          </View>
          {addressLine ? (
            <View style={styles.addressBanner}>
              <Ionicons name="navigate-outline" size={14} color="#0057D2" />
              <Text style={styles.addressBannerText} numberOfLines={2}>
                {addressLine}
              </Text>
            </View>
          ) : null}
          <View style={styles.etaCard}>
            <View style={styles.etaLeft}>
              <View style={styles.scooterIcon}>
                <Ionicons name="bicycle-outline" size={25} color="#fff" />
                <View style={styles.greenDot} />
              </View>
              <View>
                <Text style={styles.etaLabel}>
                  {etaMins != null ? 'EST. TRAVEL TIME' : 'SCHEDULED VISIT'}
                </Text>
                <Text style={styles.etaValue}>
                  {etaMins != null ? `${etaMins} min` : (booking?.time ?? '—')}
                </Text>
              </View>
            </View>
            <View style={styles.verticalDivider} />
            <View>
              <Text style={styles.etaLabel}>{distanceKm != null ? 'DISTANCE' : 'DATE'}</Text>
              <Text style={styles.distanceValue}>
                {distanceKm != null ? `${distanceKm.toFixed(1)} km` : scheduledDateLabel}
              </Text>
            </View>
          </View>
        </Pressable>

        <View style={styles.cleanerCard}>
          <View style={[styles.cleanerTop, !cleaner && styles.cleanerTopAssigning]}>
            {cleaner ? (
              <>
                <View style={styles.avatarWrap}>
                  <Image source={require('../../assets/icon.png')} style={styles.avatar} />
                  <View style={styles.onlineBadge}>
                    <Ionicons name="shield-checkmark" size={10} color="#004B30" />
                    <Text style={styles.onlineBadgeText}>Verified</Text>
                  </View>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.cleanerName}>{cleaner.name}</Text>
                  <View style={styles.ratingRow}>
                    <View style={styles.ratingPill}>
                      <Ionicons name="star" size={12} color="#F59E0B" />
                      <Text style={styles.ratingPillText}>
                        {typeof cleaner.rating === 'number' ? cleaner.rating.toFixed(1) : '—'}
                      </Text>
                    </View>
                    <Text style={styles.reviewsText}>Your professional</Text>
                  </View>
                  <Text style={styles.levelTag}>Assigned cleaner</Text>
                </View>
              </>
            ) : (
              <AssigningProfessionalBlock />
            )}
          </View>
          <View style={styles.actions}>
            <Pressable
              style={[styles.actionBtn, !booking?._id && styles.actionBtnDisabled]}
              disabled={!booking?._id}
              onPress={() => booking?._id && navigation.navigate('BookingChat', { bookingId: booking._id })}
            >
              <Ionicons name="chatbubbles-outline" size={20} color="#0057D2" />
              <Text style={styles.actionText}>In-app</Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, !cleaner?.phone && styles.actionBtnDisabled]}
              onPress={openSms}
              disabled={!cleaner?.phone}
            >
              <Ionicons name="chatbubble-outline" size={20} color="#0057D2" />
              <Text style={styles.actionText}>SMS</Text>
            </Pressable>
            <Pressable
              style={[styles.actionBtn, !cleaner?.phone && styles.actionBtnDisabled]}
              onPress={openCall}
              disabled={!cleaner?.phone}
            >
              <Ionicons name="call" size={18} color="#0057D2" />
              <Text style={styles.actionText}>Call</Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.timelineCard}>
          <View style={styles.timelineHead}>
            <Text style={styles.timelineTitle}>Service Timeline</Text>
            <View style={styles.livePill}>
              <Text style={styles.liveText}>LIVE UPDATES</Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepRail}>
              <View style={[styles.stepDot, { backgroundColor: '#006D47' }]} />
              <View style={styles.stepLineDone} />
            </View>
            <View>
              <Text style={styles.stepDoneTitle}>Booking Confirmed</Text>
              <Text style={styles.stepSub}>
                {paymentBlurb} • {confirmTime}
              </Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepRail}>
              <View style={[styles.stepDot, styles.stepDotActive]} />
              <View style={styles.stepLinePending} />
            </View>
            <View>
              <Text style={styles.stepActiveTitle}>{step2Title}</Text>
              <Text style={styles.stepSub}>{step2Sub}</Text>
            </View>
          </View>

          <View style={styles.stepRow}>
            <View style={styles.stepRail}>
              <View style={[styles.stepDot, styles.stepDotPending]} />
            </View>
            <View>
              <Text style={styles.stepPendingTitle}>Scheduled service</Text>
              <Text style={styles.stepSub}>{step3Sub}</Text>
            </View>
          </View>
        </View>

        {booking?.status === 'completed' && booking.ratingStars == null && booking._id ? (
          <Pressable
            style={styles.rateCta}
            onPress={() => navigation.navigate('RateBooking', { bookingId: booking._id })}
          >
            <Ionicons name="star-outline" size={22} color="#0057D2" />
            <Text style={styles.rateCtaText}>Rate this service</Text>
            <Ionicons name="chevron-forward" size={16} color="#0057D2" />
          </Pressable>
        ) : null}
      </ScrollView>

      <Pressable style={styles.homeBtn} onPress={() => navigation.popToTop()}>
        <Text style={styles.homeBtnText}>Back To Home</Text>
      </Pressable>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: {
    height: 72,
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  brandWrap: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  brandText: { color: '#1D4ED8', fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  safetyPill: {
    height: 28,
    borderRadius: 9999,
    paddingHorizontal: 12,
    backgroundColor: 'rgba(172,52,52,0.1)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  safetyText: { color: '#AC3434', fontSize: 12, fontWeight: '700' },
  iconBtn: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 16, paddingBottom: 260, gap: 16 },
  successCard: {
    minHeight: 187,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
    overflow: 'hidden',
  },
  successGlow: {
    position: 'absolute',
    right: -40,
    top: -40,
    width: 128,
    height: 128,
    borderRadius: 64,
    backgroundColor: 'rgba(169,192,255,0.2)',
  },
  ok: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#7EFDBE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { marginTop: 12, color: '#2C3435', fontSize: 20, fontWeight: '700' },
  id: {
    marginTop: 4,
    color: '#586161',
    fontSize: 10,
    letterSpacing: 2,
    textTransform: 'uppercase',
    textAlign: 'center',
    paddingHorizontal: 8,
  },
  priceHint: { marginTop: 8, color: '#0057D2', fontSize: 14, fontWeight: '700' },
  mapCard: {
    height: 360,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(171,179,180,0.1)',
    overflow: 'hidden',
    backgroundColor: '#0A3C52',
  },
  mapImage: { width: '100%', height: '100%', opacity: 0.75 },
  mapControls: { position: 'absolute', top: 17, right: 17, gap: 8 },
  mapControlBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addressBanner: {
    position: 'absolute',
    left: 17,
    right: 17,
    top: 17,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: 'rgba(255,255,255,0.92)',
  },
  addressBannerText: { flex: 1, color: '#2C3435', fontSize: 12, fontWeight: '600', lineHeight: 16 },
  etaCard: {
    position: 'absolute',
    left: 17,
    right: 17,
    bottom: 25,
    minHeight: 98,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.86)',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  etaLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1 },
  scooterIcon: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  greenDot: {
    position: 'absolute',
    width: 12,
    height: 12,
    borderRadius: 6,
    right: -4,
    top: -4,
    backgroundColor: '#006D47',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  etaLabel: { color: '#586161', fontSize: 10, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  etaValue: { color: '#0057D2', fontSize: 22, fontWeight: '800' },
  verticalDivider: { width: 1, height: 40, backgroundColor: 'rgba(171,179,180,0.3)' },
  distanceValue: { color: '#2C3435', fontSize: 18, fontWeight: '800', maxWidth: 120 },
  cleanerCard: {
    minHeight: 224,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(171,179,180,0.1)',
    padding: 24,
    gap: 24,
  },
  cleanerTop: { flexDirection: 'row', alignItems: 'center' },
  cleanerTopAssigning: { alignItems: 'flex-start' },
  assigningRadarHost: {
    width: 96,
    height: 96,
    marginRight: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rippleRing: {
    position: 'absolute',
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    borderColor: 'rgba(0,87,210,0.55)',
  },
  assignOrbHost: {
    width: 56,
    height: 56,
    borderRadius: 18,
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#0057D2',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.38,
    shadowRadius: 12,
    elevation: 10,
    overflow: 'hidden',
  },
  assignOrbGlow: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(255,255,255,0.22)',
    borderRadius: 18,
  },
  assignOrbRotate: { zIndex: 1, alignItems: 'center', justifyContent: 'center' },
  searchingLabelRow: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  searchingLabel: {
    color: '#0057D2',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  searchDotsRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  searchDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#0057D2',
  },
  avatarWrap: { width: 96, height: 96, marginRight: 20 },
  avatar: { width: 96, height: 96, borderRadius: 16, borderWidth: 4, borderColor: '#E9EFEF' },
  onlineBadge: {
    position: 'absolute',
    left: 7,
    right: 7,
    bottom: -8,
    height: 26,
    borderRadius: 9999,
    backgroundColor: '#006D47',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  onlineBadgeText: { color: '#004B30', fontSize: 9, fontWeight: '900' },
  cleanerName: { color: '#2C3435', fontSize: 20, fontWeight: '700' },
  assignSub: { marginTop: 6, color: '#586161', fontSize: 13, lineHeight: 18 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  ratingPill: {
    height: 26,
    borderRadius: 6,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    paddingHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  ratingPillText: { color: '#B45309', fontSize: 14, fontWeight: '700' },
  reviewsText: { color: '#586161', fontSize: 12, fontWeight: '500' },
  levelTag: {
    marginTop: 4,
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(0,87,210,0.05)',
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    color: '#0057D2',
    fontSize: 12,
    fontWeight: '600',
  },
  actions: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  actionBtn: {
    flex: 1,
    minWidth: 0,
    height: 54,
    borderRadius: 48,
    backgroundColor: '#E9EFEF',
    borderWidth: 1,
    borderColor: 'rgba(171,179,180,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: 4,
  },
  rateCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 18,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(0,87,210,0.2)',
  },
  rateCtaText: { flex: 1, fontSize: 16, fontWeight: '700', color: '#0057D2' },
  actionBtnDisabled: { opacity: 0.45 },
  actionText: { color: '#2C3435', fontSize: 16, fontWeight: '700' },
  timelineCard: {
    minHeight: 331,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(171,179,180,0.1)',
    padding: 24,
  },
  timelineHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timelineTitle: { color: '#2C3435', fontSize: 18, fontWeight: '700' },
  livePill: {
    height: 23,
    borderRadius: 9999,
    paddingHorizontal: 8,
    justifyContent: 'center',
    backgroundColor: 'rgba(0,87,210,0.1)',
  },
  liveText: { color: '#0057D2', fontSize: 10, fontWeight: '700' },
  stepRow: { marginTop: 24, flexDirection: 'row', gap: 20 },
  stepRail: { width: 20, alignItems: 'center' },
  stepDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: '#0057D2', borderWidth: 4, borderColor: 'rgba(0,87,210,0.2)' },
  stepDotPending: { backgroundColor: '#DCE4E5', borderWidth: 0 },
  stepLineDone: { width: 2, height: 54, backgroundColor: '#006D47' },
  stepLinePending: { width: 2, height: 77, backgroundColor: '#DCE4E5' },
  stepDoneTitle: { color: '#2C3435', fontSize: 14, fontWeight: '700' },
  stepActiveTitle: { color: '#0057D2', fontSize: 14, fontWeight: '700' },
  stepPendingTitle: { color: 'rgba(44,52,53,0.4)', fontSize: 14, fontWeight: '700' },
  stepSub: { marginTop: 2, color: '#586161', fontSize: 12, lineHeight: 16, maxWidth: 262 },
  homeBtn: {
    position: 'absolute',
    left: 24,
    right: 24,
    bottom: 16,
    height: 48,
    borderRadius: 16,
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  homeBtnText: { color: '#FFFFFF', fontWeight: '700' },
});
