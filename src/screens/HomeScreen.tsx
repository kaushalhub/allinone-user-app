import { Ionicons } from '@expo/vector-icons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchMyBookings, type BookingRecord } from '../api/booking';
import { fetchUserAddresses, formatAddressOneLine } from '../api/user';
import { fetchCatalogBanners, fetchCatalogServices, type CatalogBanner, type CatalogService } from '../api/catalog';
import { resolveMediaUrl } from '../config/api';
import { CategoryCard } from '../components/CategoryCard';
import { OfferBanner } from '../components/OfferBanner';
import { ServiceCard } from '../components/ServiceCard';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { getSession } from '../store/session';
import { formatBookingDateShort } from '../utils/bookingDates';
import { resolveServiceIonicon } from '../utils/serviceIcon';

type Nav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Home'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function truncateDesc(s: string, max: number) {
  const t = s.trim();
  if (t.length <= max) return t;
  return `${t.slice(0, max).trim()}…`;
}

function findSlugForServiceTitle(list: CatalogService[], title: string): string | undefined {
  const t = title.trim().toLowerCase();
  return list.find((s) => s.name.trim().toLowerCase() === t)?.slug;
}

export function HomeScreen() {
  const navigation = useNavigation<Nav>();
  const [services, setServices] = useState<CatalogService[]>([]);
  const [banners, setBanners] = useState<CatalogBanner[]>([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [catalogErr, setCatalogErr] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastBooking, setLastBooking] = useState<BookingRecord | null>(null);
  const [repeatSessionChecked, setRepeatSessionChecked] = useState(false);
  const [userLoggedIn, setUserLoggedIn] = useState(false);
  const [savedAddressLine, setSavedAddressLine] = useState<string | null>(null);

  const { locationLabel, fullAddress, isLocationLoading, locationError, refreshLocation } = useCurrentLocation();
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  /** Minimal space above tab bar; old `paddingBottom: 140` left a huge empty strip after the footer. */
  const scrollBottomPad = Math.max(24, 12 + insets.bottom);

  const loadRepeatBooking = useCallback(async () => {
    try {
      const s = await getSession();
      if (!s?.token) {
        setUserLoggedIn(false);
        setLastBooking(null);
        setSavedAddressLine(null);
        return;
      }
      setUserLoggedIn(true);
      const { bookings } = await fetchMyBookings(s.token);
      setLastBooking(bookings[0] ?? null);
      try {
        const { addresses } = await fetchUserAddresses(s.token);
        const def = addresses.find((a) => a.isDefault) || addresses[0];
        setSavedAddressLine(def ? formatAddressOneLine(def) : null);
      } catch {
        setSavedAddressLine(null);
      }
    } catch {
      setLastBooking(null);
      setSavedAddressLine(null);
    } finally {
      setRepeatSessionChecked(true);
    }
  }, []);

  const refreshCatalog = useCallback(async () => {
    setCatalogErr(null);
    try {
      const [svc, ban] = await Promise.all([fetchCatalogServices(), fetchCatalogBanners()]);
      setServices(svc.services);
      setBanners(ban.banners);
    } catch (e) {
      setCatalogErr(e instanceof Error ? e.message : 'Could not load catalog');
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  const refreshAll = useCallback(async () => {
    setRefreshing(true);
    try {
      await refreshCatalog();
      await loadRepeatBooking();
    } finally {
      setRefreshing(false);
    }
  }, [refreshCatalog, loadRepeatBooking]);

  useEffect(() => {
    void refreshCatalog();
  }, [refreshCatalog]);

  useFocusEffect(
    useCallback(() => {
      void loadRepeatBooking();
    }, [loadRepeatBooking])
  );

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void refreshAll();
  }, [refreshAll]);

  const repeatSubtitle = useMemo(() => {
    if (!repeatSessionChecked) return 'Loading…';
    if (!userLoggedIn) return 'Log in to rebook in one tap';
    if (!lastBooking) return 'No bookings yet — explore services below';
    const when = formatBookingDateShort(lastBooking.date);
    const time = lastBooking.time?.replace(/\s+/g, ' ').trim() || '';
    return time ? `${lastBooking.service} • ${when} • ${time}` : `${lastBooking.service} • ${when}`;
  }, [repeatSessionChecked, userLoggedIn, lastBooking]);

  const repeatNavigate = useCallback(() => {
    if (!lastBooking) return;
    const slug = findSlugForServiceTitle(services, lastBooking.service);
    navigation.navigate('Booking', {
      ...(slug ? { serviceSlug: slug } : {}),
      serviceTitle: lastBooking.service,
      basePrice: lastBooking.price,
      totalPrice: lastBooking.price,
    });
  }, [lastBooking, navigation, services]);

  const gridServices = services.slice(0, 8);
  const recommended = services.slice(0, 6);
  const firstSlug = services[0]?.slug;

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.topRow}>
        <View style={styles.locationWrap}>
          <Ionicons name="location-sharp" size={16} color="#0057D2" />
          <View style={styles.locationTextWrap}>
            <Text style={styles.locationLabel}>YOUR LOCATION</Text>
            <View style={styles.locationLine}>
              <Text style={styles.locationValue} numberOfLines={1}>
                {locationLabel}
              </Text>
              <Ionicons name="chevron-down" size={12} color="#2C3435" />
            </View>
            {!isLocationLoading ? (
              <Text style={styles.locationHint} numberOfLines={1} ellipsizeMode="tail">
                {fullAddress}
              </Text>
            ) : null}
            {isLocationLoading ? <Text style={styles.locationHint}>Getting GPS...</Text> : null}
            {locationError ? (
              <Pressable onPress={refreshLocation}>
                <Text style={styles.locationRetry}>Tap to retry location</Text>
              </Pressable>
            ) : null}
            {userLoggedIn && savedAddressLine ? (
              <Pressable
                onPress={() => navigation.navigate('Profile', { screen: 'SavedAddresses' })}
                style={styles.savedAddrPress}
              >
                <Text style={styles.savedAddrLabel}>SAVED ADDRESS</Text>
                <Text style={styles.savedAddrValue} numberOfLines={2}>
                  {savedAddressLine}
                </Text>
                <Text style={styles.savedAddrCta}>Manage addresses</Text>
              </Pressable>
            ) : null}
          </View>
        </View>
        <View style={styles.topIcons}>
          <View style={styles.iconButton}>
            <Ionicons name="search-outline" size={18} color="#64748B" />
          </View>
          <View style={styles.profileRing}>
            <Image source={require('../../assets/icon.png')} style={styles.profile} />
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: scrollBottomPad }]}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {catalogLoading ? (
          <ActivityIndicator style={styles.catalogSpinner} color="#0057D2" />
        ) : null}
        {catalogErr ? <Text style={styles.catalogErr}>{catalogErr}</Text> : null}
        <View style={styles.searchRow}>
          <Ionicons name="search-outline" size={18} color="#747C7D" />
          <Text style={styles.searchText}>What do you want to clean?</Text>
        </View>
        <View style={styles.refer}>
          <View style={styles.referLeft}>
            <View style={styles.referIconWrap}>
              <Svg width={20} height={19} viewBox="0 0 20 19" fill="none">
                <Path
                  d="M2 15V17V17V17H18V17V17V15H2V15M2 4H4.2C4.11667 3.85 4.0625 3.69167 4.0375 3.525C4.0125 3.35833 4 3.18333 4 3C4 2.16667 4.29167 1.45833 4.875 0.875C5.45833 0.291667 6.16667 0 7 0C7.5 0 7.9625 0.129167 8.3875 0.3875C8.8125 0.645833 9.18333 0.966667 9.5 1.35L10 2L10.5 1.35C10.8 0.95 11.1667 0.625 11.6 0.375C12.0333 0.125 12.5 0 13 0C13.8333 0 14.5417 0.291667 15.125 0.875C15.7083 1.45833 16 2.16667 16 3C16 3.18333 15.9875 3.35833 15.9625 3.525C15.9375 3.69167 15.8833 3.85 15.8 4H18C18.55 4 19.0208 4.19583 19.4125 4.5875C19.8042 4.97917 20 5.45 20 6V17C20 17.55 19.8042 18.0208 19.4125 18.4125C19.0208 18.8042 18.55 19 18 19H2C1.45 19 0.979167 18.8042 0.5875 18.4125C0.195833 18.0208 0 17.55 0 17V6C0 5.45 0.195833 4.97917 0.5875 4.5875C0.979167 4.19583 1.45 4 2 4V4M2 12H18V6V6V6H12.9L15 8.85L13.4 10L10 5.4L6.6 10L5 8.85L7.05 6H2V6V6V12V12M7 4C7.28333 4 7.52083 3.90417 7.7125 3.7125C7.90417 3.52083 8 3.28333 8 3C8 2.71667 7.90417 2.47917 7.7125 2.2875C7.52083 2.09583 7.28333 2 7 2C6.71667 2 6.47917 2.09583 6.2875 2.2875C6.09583 2.47917 6 2.71667 6 3C6 3.28333 6.09583 3.52083 6.2875 3.7125C6.47917 3.90417 6.71667 4 7 4V4M13 4C13.2833 4 13.5208 3.90417 13.7125 3.7125C13.9042 3.52083 14 3.28333 14 3C14 2.71667 13.9042 2.47917 13.7125 2.2875C13.5208 2.09583 13.2833 2 13 2C12.7167 2 12.4792 2.09583 12.2875 2.2875C12.0958 2.47917 12 2.71667 12 3C12 3.28333 12.0958 3.52083 12.2875 3.7125C12.4792 3.90417 12.7167 4 13 4V4"
                  fill="#E6FFED"
                />
              </Svg>
            </View>
            <View>
              <Text style={styles.referTitle}>Invite & Earn ₹50</Text>
              <Text style={styles.referSub}>Get ₹50 for every friend who joins!</Text>
            </View>
          </View>
          <Pressable style={styles.invite}><Text style={styles.inviteText}>Invite</Text></Pressable>
        </View>

        {banners.length === 0 ? (
          <View style={[styles.bannerFullBleed, { width: windowWidth }]}>
            <OfferBanner
              title="50% OFF on your first booking"
              description="Experience premium deep cleaning with verified professionals today."
              kicker="LIMITED TIME OFFER"
              fullBleed
            />
          </View>
        ) : (
          banners.map((b) => (
            <View key={b.id} style={[styles.bannerFullBleed, { width: windowWidth }]}>
              <OfferBanner
                title={b.title}
                imageUrl={resolveMediaUrl(b.imageUrl)}
                targetUrl={b.targetUrl || null}
                fullBleed
              />
            </View>
          ))
        )}
        <Pressable
          style={[styles.repeat, userLoggedIn && !lastBooking && styles.repeatDisabled]}
          disabled={userLoggedIn && !lastBooking}
          onPress={() => {
            if (!userLoggedIn) {
              navigation.navigate('Login');
              return;
            }
            if (lastBooking) repeatNavigate();
          }}
        >
          <View style={styles.repeatLeft}>
            <View style={styles.repeatIconWrap}>
              <Ionicons name="time-outline" size={18} color="#00603E" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.repeatTitle}>Repeat last booking</Text>
              <Text style={styles.repeatSub} numberOfLines={2}>
                {repeatSubtitle}
              </Text>
            </View>
          </View>
          <View style={styles.arrowBtn}>
            <Ionicons name="arrow-forward" size={16} color="#2C3435" />
          </View>
        </Pressable>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Cleaning Services</Text>
          <Text style={styles.link}>View All</Text>
        </View>
        <View style={styles.grid}>
          {gridServices.length === 0 && !catalogLoading ? (
            <Text style={styles.emptyCatalog}>No services available yet.</Text>
          ) : (
            gridServices.map((item) => (
              <CategoryCard
                key={item.slug}
                title={item.name}
                icon={resolveServiceIonicon(item.icon)}
                iconBg={item.iconBg}
                iconColor={item.iconColor}
                onPress={() => navigation.navigate('ServiceDetail', { slug: item.slug })}
              />
            ))
          )}
        </View>

        <View style={styles.sectionHead}>
          <Text style={styles.sectionTitle}>Recommended for you</Text>
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {recommended.length === 0 && !catalogLoading ? (
            <Text style={styles.emptyCatalog}>No recommendations yet.</Text>
          ) : (
            recommended.map((item) => (
              <ServiceCard
                key={item.slug}
                title={item.name}
                rating={4.8}
                price={item.priceAmount}
                imageUri={resolveMediaUrl(item.imageUrl)}
                subtitle={truncateDesc(item.description, 90)}
                onPress={() => navigation.navigate('ServiceDetail', { slug: item.slug })}
              />
            ))
          )}
        </ScrollView>

        <View style={styles.trust}>
          <View style={styles.avatarRow}>
            <Image source={require('../../assets/icon.png')} style={styles.smallAvatar} />
            <Image source={require('../../assets/icon.png')} style={[styles.smallAvatar, { marginLeft: -8 }]} />
            <Image source={require('../../assets/icon.png')} style={[styles.smallAvatar, { marginLeft: -8 }]} />
            <View style={styles.plusBadge}><Text style={styles.plusBadgeText}>10k+</Text></View>
          </View>
          <Text style={styles.trustTitle}>Trusted by 10,000+ homes</Text>
          <Text style={styles.trustSub}>Join our community of happy customers who trust CleanSwift.</Text>
        </View>

        <Pressable
          style={[styles.quickClean, !firstSlug && styles.quickCleanDisabled]}
          onPress={() => {
            if (firstSlug) navigation.navigate('ServiceDetail', { slug: firstSlug });
          }}
          disabled={!firstSlug}
        >
          <Ionicons name="flash" size={16} color="#fff" />
          <Text style={styles.quickCleanText}>Quick Clean</Text>
        </Pressable>

        <View
          style={[styles.madeInIndiaFooter, { width: windowWidth }]}
          accessible
          accessibilityLabel="Proudly made in India"
        >
          <View style={styles.madeInIndiaInner}>
            <View style={styles.madeInIndiaTaglineRow}>
              <Text style={styles.madeInIndiaTagline}>Proudly made in India</Text>
              <Ionicons name="heart" size={22} color="#EF4444" style={styles.madeInIndiaHeartIcon} />
            </View>
            <View style={styles.madeInIndiaRule} />
            <Text style={styles.madeInIndiaBrand}>cleanswift</Text>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  content: { paddingHorizontal: 24, gap: 16, paddingTop: 16 },
  topRow: {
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
  locationTextWrap: { flex: 1 },
  locationLabel: { color: '#747C7D', fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  locationLine: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  locationValue: { color: '#2C3435', fontSize: 14, fontWeight: '700', flexShrink: 1, paddingRight: 2 },
  locationHint: { color: '#8A9496', fontSize: 9.5, marginTop: 2, lineHeight: 13, paddingRight: 8 },
  locationRetry: { color: '#0057D2', fontSize: 10, fontWeight: '700', marginTop: 1 },
  savedAddrPress: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E9EFEF',
  },
  savedAddrLabel: { color: '#747C7D', fontSize: 10, fontWeight: '700', letterSpacing: 0.5 },
  savedAddrValue: { marginTop: 4, color: '#2C3435', fontSize: 13, fontWeight: '600', lineHeight: 18 },
  savedAddrCta: { marginTop: 4, color: '#006499', fontSize: 12, fontWeight: '700' },
  topIcons: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  iconButton: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  profileRing: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#A9C0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profile: { width: 36, height: 36, borderRadius: 18 },
  searchRow: {
    backgroundColor: '#F0F4F4',
    borderRadius: 48,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    minHeight: 71,
  },
  searchText: { color: '#ABB3B4', fontSize: 16, fontWeight: '400' },
  refer: {
    backgroundColor: 'rgba(126,253,190,0.3)',
    borderRadius: 48,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(0,109,71,0.2)',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    minHeight: 87,
  },
  referLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 },
  referIconWrap: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#006D47', alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  referTitle: { color: '#2C3435', fontWeight: '700', fontSize: 14 },
  referSub: { color: '#586161', fontSize: 11, marginTop: 2, lineHeight: 16 },
  invite: { backgroundColor: '#006D47', borderRadius: 9999, paddingHorizontal: 16, paddingVertical: 8 },
  inviteText: { color: '#E6FFED', fontWeight: '700', fontSize: 12 },
  repeat: {
    backgroundColor: '#FFFFFF',
    borderRadius: 32,
    padding: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderLeftWidth: 4,
    borderLeftColor: '#006D47',
    minHeight: 96,
  },
  repeatLeft: { flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 10 },
  repeatIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#7EFDBE', alignItems: 'center', justifyContent: 'center', marginRight: 16 },
  repeatTitle: { fontSize: 16, fontWeight: '700', color: '#2C3435' },
  repeatSub: { color: '#586161', fontSize: 12, marginTop: 2, lineHeight: 17 },
  repeatDisabled: { opacity: 0.55 },
  arrowBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#E3E9EA', alignItems: 'center', justifyContent: 'center' },
  sectionHead: { marginTop: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: '#2C3435', fontSize: 20, fontWeight: '800' },
  link: { color: '#0057D2', fontWeight: '700', fontSize: 14 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  trust: { backgroundColor: '#F0F4F4', borderRadius: 32, paddingVertical: 32, paddingHorizontal: 32, alignItems: 'center', marginTop: 6 },
  trustTitle: { color: '#2C3435', fontSize: 18, fontWeight: '700' },
  trustSub: { color: '#586161', marginTop: 8, textAlign: 'center', fontSize: 14, lineHeight: 20 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 8 },
  smallAvatar: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#fff' },
  plusBadge: { marginLeft: -12, backgroundColor: '#7EFDBE', borderRadius: 20, paddingHorizontal: 8, paddingVertical: 10, borderWidth: 2, borderColor: '#fff' },
  plusBadgeText: { color: '#2C3435', fontWeight: '700', fontSize: 10 },
  quickClean: {
    marginTop: 6,
    backgroundColor: '#0057D2',
    borderRadius: 16,
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    shadowColor: '#0057D2',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 6,
  },
  quickCleanText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  quickCleanDisabled: { opacity: 0.5 },
  madeInIndiaFooter: {
    marginHorizontal: -24,
    marginTop: 8,
    paddingTop: 28,
    paddingBottom: 32,
    alignSelf: 'center',
  },
  madeInIndiaInner: {
    paddingHorizontal: 24,
  },
  madeInIndiaTaglineRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: 6,
  },
  madeInIndiaTagline: {
    fontSize: 26,
    fontWeight: '800',
    color: '#333333',
    letterSpacing: -0.8,
    lineHeight: 32,
  },
  madeInIndiaHeartIcon: { marginTop: 2 },
  madeInIndiaRule: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(51,51,51,0.18)',
    marginTop: 22,
    marginBottom: 16,
  },
  madeInIndiaBrand: {
    fontSize: 13,
    fontWeight: '700',
    color: '#333333',
    letterSpacing: -0.2,
    textTransform: 'lowercase',
  },
  catalogSpinner: { marginVertical: 12 },
  catalogErr: { color: '#AC3434', fontSize: 14, marginBottom: 8 },
  emptyCatalog: { color: '#586161', fontSize: 14, width: '100%', paddingVertical: 8 },
  /** Cancels ScrollView horizontal padding so hero spans screen width */
  bannerFullBleed: {
    marginHorizontal: -24,
    marginBottom: 12,
    alignSelf: 'center',
  },
});
