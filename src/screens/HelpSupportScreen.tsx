import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { createSupportTicket, fetchSupportTickets, type SupportTicket } from '../api/support';
import { ProfileStackParamList } from '../navigation/types';
import { getSession } from '../store/session';

type Props = NativeStackScreenProps<ProfileStackParamList, 'HelpSupport'>;

export function HelpSupportScreen({ navigation }: Props) {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async (silent: boolean) => {
    setErr(null);
    if (!silent) setLoading(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setTickets([]);
        return;
      }
      const { tickets: list } = await fetchSupportTickets(session.token);
      setTickets(list);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load tickets');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const submit = async () => {
    const session = await getSession();
    if (!session?.token) return;
    const s = subject.trim();
    const b = body.trim();
    if (!s || !b) {
      setErr('Subject and message are required.');
      return;
    }
    setSending(true);
    setErr(null);
    try {
      await createSupportTicket(session.token, s, b);
      setSubject('');
      setBody('');
      await load(true);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not create ticket');
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.back}>
          <Ionicons name="chevron-back" size={22} color="#1D4ED8" />
        </Pressable>
        <Text style={styles.title}>Help &amp; Support</Text>
        <View style={{ width: 40 }} />
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); void load(true); }} />}
      >
        <Text style={styles.intro}>Submit a ticket — our team will respond in the app (status updates coming soon).</Text>
        {err ? <Text style={styles.err}>{err}</Text> : null}
        <Text style={styles.fieldLbl}>Subject</Text>
        <TextInput style={styles.input} value={subject} onChangeText={setSubject} placeholder="Brief issue title" placeholderTextColor="#94A3B8" />
        <Text style={styles.fieldLbl}>Message</Text>
        <TextInput
          style={[styles.input, styles.inputTall]}
          value={body}
          onChangeText={setBody}
          placeholder="Describe what happened…"
          placeholderTextColor="#94A3B8"
          multiline
        />
        <Pressable style={[styles.submitBtn, sending && { opacity: 0.7 }]} onPress={() => void submit()} disabled={sending}>
          {sending ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitText}>Submit ticket</Text>}
        </Pressable>

        <Text style={styles.section}>Your tickets</Text>
        {loading ? <ActivityIndicator color="#0057D2" style={{ marginVertical: 16 }} /> : null}
        {tickets.length === 0 && !loading ? <Text style={styles.empty}>No tickets yet.</Text> : null}
        {tickets.map((t) => (
          <View key={t._id} style={styles.card}>
            <View style={styles.cardTop}>
              <Text style={styles.cardSubject}>{t.subject}</Text>
              <Text style={styles.cardStatus}>{t.status}</Text>
            </View>
            <Text style={styles.cardBody} numberOfLines={4}>
              {t.body}
            </Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E9EFEF' },
  back: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: '#2C3435' },
  scroll: { padding: 16, paddingBottom: 40, gap: 10 },
  intro: { fontSize: 14, color: '#586161', lineHeight: 21, marginBottom: 8 },
  err: { color: '#AC3434', fontSize: 14 },
  fieldLbl: { marginTop: 8, fontSize: 12, fontWeight: '700', color: '#586161', textTransform: 'uppercase' },
  input: { marginTop: 6, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, fontSize: 16, backgroundColor: '#fff', color: '#2C3435' },
  inputTall: { minHeight: 100, textAlignVertical: 'top' },
  submitBtn: { marginTop: 12, backgroundColor: '#0057D2', borderRadius: 9999, paddingVertical: 14, alignItems: 'center' },
  submitText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  section: { marginTop: 28, fontSize: 16, fontWeight: '800', color: '#2C3435' },
  empty: { color: '#94A3B8', marginTop: 8 },
  card: { marginTop: 10, padding: 16, borderRadius: 16, backgroundColor: '#fff', borderWidth: 1, borderColor: '#EEF2F6' },
  cardTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  cardSubject: { flex: 1, fontSize: 16, fontWeight: '700', color: '#2C3435' },
  cardStatus: { fontSize: 11, fontWeight: '800', color: '#006499', textTransform: 'uppercase' },
  cardBody: { marginTop: 8, fontSize: 14, color: '#586161', lineHeight: 20 },
});
