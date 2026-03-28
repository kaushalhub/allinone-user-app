import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { fetchBooking, type BookingCleanerSummary, type BookingRecord } from '../api/booking';
import { RootStackParamList } from '../navigation/types';
import { getSession } from '../store/session';

type Props = NativeStackScreenProps<RootStackParamList, 'LiveTracking'>;

function getCleaner(b: BookingRecord | null): BookingCleanerSummary | null {
  const c = b?.cleanerId;
  if (c && typeof c === 'object' && 'name' in c) return c;
  return null;
}

export function LiveTrackingScreen({ navigation, route }: Props) {
  const { bookingId } = route.params;
  const [booking, setBooking] = useState<BookingRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setBooking(null);
        return;
      }
      const { booking: b } = await fetchBooking(session.token, bookingId);
      setBooking(b);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load booking');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const cleaner = getCleaner(booking);
  const addr = booking?.address;
  const lat = typeof addr?.lat === 'number' ? addr.lat : null;
  const lng = typeof addr?.lng === 'number' ? addr.lng : null;
  const cLat = cleaner?.location?.lat;
  const cLng = cleaner?.location?.lng;

  const region = useMemo(() => {
    if (lat != null && lng != null && typeof cLat === 'number' && typeof cLng === 'number') {
      return {
        latitude: (lat + cLat) / 2,
        longitude: (lng + cLng) / 2,
        latitudeDelta: Math.max(0.04, Math.abs(lat - cLat) * 2.5),
        longitudeDelta: Math.max(0.04, Math.abs(lng - cLng) * 2.5),
      };
    }
    if (lat != null && lng != null) {
      return { latitude: lat, longitude: lng, latitudeDelta: 0.06, longitudeDelta: 0.06 };
    }
    if (typeof cLat === 'number' && typeof cLng === 'number') {
      return { latitude: cLat, longitude: cLng, latitudeDelta: 0.06, longitudeDelta: 0.06 };
    }
    return { latitude: 28.6139, longitude: 77.209, latitudeDelta: 0.2, longitudeDelta: 0.2 };
  }, [lat, lng, cLat, cLng]);

  const canMap = (lat != null && lng != null) || (typeof cLat === 'number' && typeof cLng === 'number');

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color="#1D4ED8" />
        </Pressable>
        <Text style={styles.title}>Live tracking</Text>
        <View style={{ width: 40 }} />
      </View>
      {loading ? <ActivityIndicator style={{ marginTop: 24 }} color="#0057D2" /> : null}
      {err ? <Text style={styles.err}>{err}</Text> : null}
      {!loading && !canMap ? (
        <Text style={styles.fallback}>
          Add GPS coordinates to your saved address for a map preview. Cleaner last known location may still show if
          assigned.
        </Text>
      ) : null}
      {!loading && canMap ? (
        <MapView
          style={styles.map}
          provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
          initialRegion={region}
          region={region}
        >
          {lat != null && lng != null ? (
            <Marker coordinate={{ latitude: lat, longitude: lng }} title="Your address" pinColor="#0057D2" />
          ) : null}
          {typeof cLat === 'number' && typeof cLng === 'number' ? (
            <Marker coordinate={{ latitude: cLat, longitude: cLng }} title={cleaner?.name || 'Cleaner'} pinColor="#006D47" />
          ) : null}
        </MapView>
      ) : null}
      <View style={styles.footer}>
        <Text style={styles.footerText}>
          ETA is approximate. Positions update when the cleaner app reports location (coming soon).
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E9EFEF' },
  back: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: '#2C3435' },
  err: { color: '#AC3434', padding: 16 },
  fallback: { padding: 20, fontSize: 14, color: '#586161', lineHeight: 21 },
  map: { flex: 1, minHeight: 320 },
  footer: { padding: 16, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E9EFEF' },
  footerText: { fontSize: 12, color: '#64748B', lineHeight: 17 },
});
