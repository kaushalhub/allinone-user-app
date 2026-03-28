import { Ionicons } from '@expo/vector-icons';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';

import { fetchBookingMessages, postBookingMessage, type BookingMessage } from '../api/booking';
import { RootStackParamList } from '../navigation/types';
import { getSession } from '../store/session';

type Props = NativeStackScreenProps<RootStackParamList, 'BookingChat'>;

export function BookingChatScreen({ navigation, route }: Props) {
  const { bookingId } = route.params;
  const [messages, setMessages] = useState<BookingMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setMessages([]);
        return;
      }
      const { messages: list } = await fetchBookingMessages(session.token, bookingId);
      setMessages(list);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load messages');
    } finally {
      setLoading(false);
    }
  }, [bookingId]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const send = async () => {
    const t = text.trim();
    if (!t || sending) return;
    const session = await getSession();
    if (!session?.token) return;
    setSending(true);
    setErr(null);
    try {
      const { message } = await postBookingMessage(session.token, bookingId, t);
      setMessages((prev) => [...prev, message]);
      setText('');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Send failed');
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
        <Text style={styles.title}>Chat</Text>
        <View style={{ width: 40 }} />
      </View>
      <Text style={styles.hint}>
        Messages go to CleanSwift support. Your assigned cleaner may reply when on the way.
      </Text>
      {err ? <Text style={styles.err}>{err}</Text> : null}
      {loading ? <ActivityIndicator style={{ marginTop: 24 }} color="#0057D2" /> : null}
      <FlatList
        data={messages}
        keyExtractor={(item) => item._id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const mine = item.from === 'user';
          return (
            <View style={[styles.bubble, mine ? styles.bubbleUser : styles.bubbleOther]}>
              <Text style={[styles.bubbleMeta, !mine && styles.bubbleMetaDark]}>
                {mine ? 'You' : item.from === 'cleaner' ? 'Cleaner' : 'Support'}
              </Text>
              <Text style={[styles.bubbleText, !mine && styles.bubbleTextDark]}>{item.text}</Text>
            </View>
          );
        }}
        ListEmptyComponent={
          !loading ? <Text style={styles.empty}>No messages yet. Say hi to coordinate your visit.</Text> : null
        }
      />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder="Type a message…"
            placeholderTextColor="#94A3B8"
            multiline
            maxLength={2000}
          />
          <Pressable style={[styles.sendBtn, (!text.trim() || sending) && { opacity: 0.5 }]} onPress={() => void send()} disabled={!text.trim() || sending}>
            {sending ? <ActivityIndicator color="#fff" /> : <Ionicons name="send" size={20} color="#fff" />}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 10, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#E9EFEF' },
  back: { width: 40, height: 40, justifyContent: 'center', alignItems: 'center' },
  title: { flex: 1, textAlign: 'center', fontSize: 17, fontWeight: '700', color: '#2C3435' },
  hint: { paddingHorizontal: 16, paddingVertical: 10, fontSize: 12, color: '#64748B', lineHeight: 17 },
  err: { color: '#AC3434', paddingHorizontal: 16, fontSize: 13 },
  list: { padding: 16, paddingBottom: 8, gap: 10 },
  bubble: { maxWidth: '88%', padding: 12, borderRadius: 16 },
  bubbleUser: { alignSelf: 'flex-end', backgroundColor: '#0057D2' },
  bubbleOther: { alignSelf: 'flex-start', backgroundColor: '#E8EDF2' },
  bubbleMeta: { fontSize: 10, fontWeight: '700', color: 'rgba(255,255,255,0.85)', marginBottom: 4 },
  bubbleMetaDark: { color: '#64748B' },
  bubbleText: { fontSize: 15, lineHeight: 21, color: '#FFFFFF' },
  bubbleTextDark: { color: '#2C3435' },
  empty: { textAlign: 'center', color: '#94A3B8', marginTop: 32, paddingHorizontal: 24 },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', padding: 12, gap: 8, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#E9EFEF' },
  input: { flex: 1, minHeight: 44, maxHeight: 120, borderWidth: 1, borderColor: '#E2E8F0', borderRadius: 12, paddingHorizontal: 14, paddingVertical: 10, fontSize: 16, color: '#2C3435' },
  sendBtn: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#0057D2', alignItems: 'center', justifyContent: 'center' },
});
