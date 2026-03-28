import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { rateBooking } from '../api/booking';
import { RootStackParamList } from '../navigation/types';
import { getSession } from '../store/session';

type Props = NativeStackScreenProps<RootStackParamList, 'RateBooking'>;

export function RateBookingScreen({ navigation, route }: Props) {
  const { bookingId } = route.params;
  const [stars, setStars] = useState(5);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const submit = async () => {
    setErr(null);
    setSaving(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setErr('Please log in again.');
        return;
      }
      await rateBooking(session.token, bookingId, stars, comment.trim() || undefined);
      navigation.goBack();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not submit rating');
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="close" size={24} color="#64748B" />
        </Pressable>
        <Text style={styles.title}>Rate your service</Text>
        <View style={{ width: 40 }} />
      </View>
      <View style={styles.body}>
        <Text style={styles.label}>How was your cleaning?</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((s) => (
            <Pressable key={s} onPress={() => setStars(s)} hitSlop={8}>
              <Ionicons name={s <= stars ? 'star' : 'star-outline'} size={40} color="#F6C344" />
            </Pressable>
          ))}
        </View>
        <Text style={styles.label}>Comments (optional)</Text>
        <TextInput
          style={styles.input}
          value={comment}
          onChangeText={setComment}
          placeholder="Tell us what stood out…"
          placeholderTextColor="#94A3B8"
          multiline
          maxLength={500}
        />
        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Pressable style={[styles.btn, saving && { opacity: 0.7 }]} onPress={() => void submit()} disabled={saving}>
          {saving ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Submit rating</Text>}
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E9EFEF' },
  back: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: '#2C3435' },
  body: { padding: 24, gap: 16 },
  label: { fontSize: 14, fontWeight: '700', color: '#586161' },
  starsRow: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginVertical: 8 },
  input: { minHeight: 100, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 16, padding: 14, fontSize: 16, color: '#2C3435', textAlignVertical: 'top', backgroundColor: '#fff' },
  err: { color: '#AC3434', fontSize: 14 },
  btn: { marginTop: 8, backgroundColor: '#0057D2', borderRadius: 9999, paddingVertical: 14, alignItems: 'center' },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
