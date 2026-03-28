import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { useFocusEffect } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { fetchWalletTransactions, type WalletTransactionRecord } from '../api/wallet';
import { ProfileStackParamList } from '../navigation/types';
import { getProfileWithSessionToken } from '../services/authApi';
import { getSession } from '../store/session';
import { formatRupeeInr } from '../utils/price';

/** Product copy — align with backend when you add a referral config endpoint. */
/** Matches backend `REFERRAL_BONUS` in auth.controller.js */
const REFERRAL_REWARD_INR = 50;

type Props = NativeStackScreenProps<ProfileStackParamList, 'Referral'>;

function startOfThisMonth(): number {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), 1).getTime();
}

function isReferralCredit(tx: WalletTransactionRecord): boolean {
  return tx.type === 'credit' && String(tx.reason || '').toLowerCase() === 'referral';
}

export function ReferralScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<WalletTransactionRecord[]>([]);

  const load = useCallback(async (silent: boolean) => {
    setErr(null);
    if (!silent) setLoading(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setLoggedIn(false);
        setReferralCode(null);
        setTransactions([]);
        return;
      }
      setLoggedIn(true);
      const [{ user }, { transactions: txs }] = await Promise.all([
        getProfileWithSessionToken(session.token),
        fetchWalletTransactions(session.token),
      ]);
      setReferralCode(user.referralCode?.trim() ? String(user.referralCode).toUpperCase() : null);
      setTransactions(txs);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load referral data');
      setReferralCode(null);
      setTransactions([]);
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

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    void load(true);
  }, [load]);

  const referralCredits = useMemo(() => transactions.filter(isReferralCredit), [transactions]);

  const totalEarned = useMemo(
    () => referralCredits.reduce((s, t) => s + (typeof t.amount === 'number' ? t.amount : 0), 0),
    [referralCredits]
  );

  const monthStart = startOfThisMonth();
  const referralsThisMonth = useMemo(
    () =>
      referralCredits.filter((t) => {
        if (!t.createdAt) return false;
        const ts = new Date(t.createdAt).getTime();
        return !Number.isNaN(ts) && ts >= monthStart;
      }).length,
    [referralCredits, monthStart]
  );

  const inviteBody = useMemo(() => {
    const code = referralCode || 'YOURCODE';
    return [
      "I'm inviting you to CleanSwift — professional home cleaning.",
      '',
      `Use my referral code: ${code}`,
      `Get ₹${REFERRAL_REWARD_INR} off on your first booking.`,
      '',
      'Download the CleanSwift app and enter the code when you sign up.',
    ].join('\n');
  }, [referralCode]);

  const copyCode = async () => {
    if (!referralCode) return;
    try {
      await Clipboard.setStringAsync(referralCode);
      Alert.alert('Copied', 'Referral code copied to clipboard.');
    } catch {
      Alert.alert('Copy failed', 'Please copy the code manually.');
    }
  };

  const shareWhatsApp = async () => {
    if (!referralCode) {
      Alert.alert('No code', 'Log in again to load your referral code.');
      return;
    }
    const url = `https://wa.me/?text=${encodeURIComponent(inviteBody)}`;
    const ok = await Linking.canOpenURL(url);
    if (!ok) {
      Alert.alert('WhatsApp', 'Could not open WhatsApp on this device.');
      return;
    }
    await Linking.openURL(url);
  };

  const steps = useMemo(
    () => [
      {
        tag: 'Step 01',
        title: 'Send Invite',
        desc: `Share your referral code with friends via WhatsApp or social platforms.`,
        icon: 'paper-plane-outline' as const,
        iconColor: '#006D47',
        iconBg: 'rgba(126,253,190,0.3)',
        chipBg: '#7EFDBE',
        chipColor: '#006D47',
      },
      {
        tag: 'Step 02',
        title: 'Friend Books',
        desc: `Your friend uses your code to get ₹${REFERRAL_REWARD_INR} off on their first professional cleaning.`,
        icon: 'clipboard-outline' as const,
        iconColor: '#0057D2',
        iconBg: 'rgba(169,192,255,0.3)',
        chipBg: '#A9C0FF',
        chipColor: '#0057D2',
      },
      {
        tag: 'Step 03',
        title: 'You Earn',
        desc: `Once their service is complete, ₹${REFERRAL_REWARD_INR} reward is credited to your wallet.`,
        icon: 'cash-outline' as const,
        iconColor: '#006499',
        iconBg: 'rgba(115,191,255,0.3)',
        chipBg: '#73BFFF',
        chipColor: '#006499',
      },
    ],
    []
  );

  const statsSub =
    referralsThisMonth === 0
      ? 'No successful referrals this month yet'
      : `${referralsThisMonth} successful referral${referralsThisMonth === 1 ? '' : 's'} this month`;

  const bottomPad = Math.max(32, 16 + insets.bottom);

  if (!loading && !loggedIn) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <View style={styles.header}>
          <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Ionicons name="chevron-back" size={16} color="#1D4ED8" />
          </Pressable>
          <Text style={styles.headerTitle}>Refer &amp; Earn</Text>
        </View>
        <View style={styles.guestBox}>
          <Text style={styles.guestTitle}>Log in to refer friends</Text>
          <Text style={styles.guestSub}>Your personal code and rewards show up after you sign in.</Text>
          <Pressable style={styles.loginBtn} onPress={() => navigation.getParent()?.navigate('Login' as never)}>
            <Text style={styles.loginBtnText}>Log in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <Pressable onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="chevron-back" size={16} color="#1D4ED8" />
        </Pressable>
        <Text style={styles.headerTitle}>Refer &amp; Earn</Text>
      </View>

      {loading && loggedIn ? (
        <ActivityIndicator style={{ marginTop: 32 }} color="#0057D2" />
      ) : (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.content, { paddingBottom: bottomPad }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          {err ? <Text style={styles.err}>{err}</Text> : null}

          <View style={styles.heroCard}>
            <View style={styles.heroGlow} />
            <View style={styles.heroIconWrap}>
              <View style={styles.heroIconCircle}>
                <Ionicons name="gift-outline" size={34} color="#0057D2" />
              </View>
            </View>

            <Text style={styles.heroTitle}>
              Refer a Friend &amp; Earn {'\n'}₹{REFERRAL_REWARD_INR}
            </Text>
            <Text style={styles.heroDesc}>
              Share the joy of a spotless home. You and your friend both get ₹{REFERRAL_REWARD_INR} when they complete
              their first booking.
            </Text>

            <View style={styles.codeBox}>
              <Text style={styles.codeLabel}>Your Referral Code</Text>
              <View style={styles.codeRow}>
                <Text style={styles.codeValue} selectable>
                  {referralCode ?? '—'}
                </Text>
                <Pressable
                  style={[styles.copyBtn, !referralCode && { opacity: 0.4 }]}
                  disabled={!referralCode}
                  onPress={() => void copyCode()}
                >
                  <Ionicons name="copy-outline" size={18} color="#0057D2" />
                </Pressable>
              </View>
              {!referralCode ? (
                <Text style={styles.codeHint}>We could not load a code. Pull to refresh or contact support.</Text>
              ) : null}
            </View>

            <Pressable
              style={[styles.whatsappBtn, !referralCode && { opacity: 0.55 }]}
              disabled={!referralCode}
              onPress={() => void shareWhatsApp()}
            >
              <Ionicons name="logo-whatsapp" size={20} color="#F9F8FF" />
              <Text style={styles.whatsappText}>Invite via WhatsApp</Text>
            </Pressable>
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>How it Works</Text>
            <View style={styles.stepsWrap}>
              <View style={styles.progressLine} />
              {steps.map((step) => (
                <View key={step.tag} style={styles.stepCard}>
                  <View style={[styles.stepIconWrap, { backgroundColor: step.iconBg }]}>
                    <Ionicons name={step.icon} size={22} color={step.iconColor} />
                  </View>
                  <View style={styles.stepBody}>
                    <View style={[styles.stepTag, { backgroundColor: step.chipBg }]}>
                      <Text style={[styles.stepTagText, { color: step.chipColor }]}>{step.tag}</Text>
                    </View>
                    <Text style={styles.stepTitle}>{step.title}</Text>
                    <Text style={styles.stepDesc}>{step.desc}</Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View style={styles.statsCard}>
            <View style={styles.statsLeft}>
              <View style={styles.statsIconWrap}>
                <Ionicons name="sparkles-outline" size={18} color="#006D47" />
              </View>
              <View style={{ flexShrink: 1 }}>
                <Text style={styles.statsTitle}>Referral history</Text>
                <Text style={styles.statsSub}>{statsSub}</Text>
                <Text style={styles.statsMeta}>
                  {referralCredits.length} lifetime successful referral{referralCredits.length === 1 ? '' : 's'}
                </Text>
              </View>
            </View>
            <View style={styles.statsRight}>
              <Text style={styles.statsAmount}>{formatRupeeInr(totalEarned)}</Text>
              <Text style={styles.statsCaption}>Total earned</Text>
            </View>
          </View>

          <Pressable
            style={styles.termsRow}
            onPress={() =>
              Alert.alert(
                'Referral terms',
                [
                  `• Reward of ₹${REFERRAL_REWARD_INR} is credited when your friend's first booking is completed.`,
                  '• Your friend must enter your referral code at signup.',
                  '• CleanSwift may change or end the program with notice in the app.',
                ].join('\n\n')
              )
            }
          >
            <Text style={styles.termsText}>Terms and Conditions</Text>
            <Ionicons name="chevron-forward" size={12} color="#586161" />
          </Pressable>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: {
    height: 64,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    width: 32,
    height: 32,
    borderRadius: 999,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    marginLeft: 8,
    color: '#1D4ED8',
    fontSize: 18,
    lineHeight: 28,
    fontWeight: '700',
  },
  err: { color: '#AC3434', fontSize: 14, marginBottom: 8 },
  guestBox: { padding: 24, gap: 12 },
  guestTitle: { fontSize: 20, fontWeight: '800', color: '#2C3435' },
  guestSub: { fontSize: 15, color: '#586161', lineHeight: 22 },
  loginBtn: {
    alignSelf: 'flex-start',
    marginTop: 8,
    backgroundColor: '#0057D2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 9999,
  },
  loginBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  content: { paddingHorizontal: 16, gap: 32, paddingTop: 16 },
  heroCard: {
    backgroundColor: '#F0F4F4',
    borderRadius: 32,
    paddingHorizontal: 32,
    paddingTop: 56,
    paddingBottom: 32,
    gap: 24,
    overflow: 'hidden',
  },
  heroGlow: {
    position: 'absolute',
    width: 192,
    height: 192,
    top: -48,
    right: -48,
    borderRadius: 96,
    backgroundColor: 'rgba(0,87,210,0.12)',
  },
  heroIconWrap: { alignItems: 'center' },
  heroIconCircle: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(169,192,255,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroTitle: {
    color: '#2C3435',
    textAlign: 'center',
    fontSize: 40 / 1.3333,
    lineHeight: 36,
    fontWeight: '800',
    letterSpacing: -0.75,
  },
  heroDesc: {
    color: '#586161',
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 23,
    paddingHorizontal: 8,
  },
  codeBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 48,
    borderWidth: 1,
    borderColor: 'rgba(171,179,180,0.15)',
    padding: 24,
  },
  codeLabel: {
    color: '#747C7D',
    textAlign: 'center',
    textTransform: 'uppercase',
    letterSpacing: 1,
    fontSize: 10,
    lineHeight: 15,
    fontWeight: '700',
  },
  codeRow: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeValue: {
    flex: 1,
    color: '#0057D2',
    letterSpacing: 2.4,
    fontSize: 22,
    lineHeight: 30,
    fontWeight: '700',
  },
  codeHint: { marginTop: 10, textAlign: 'center', fontSize: 12, color: '#94A3B8', lineHeight: 17 },
  copyBtn: {
    width: 40,
    height: 40,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappBtn: {
    height: 48,
    borderRadius: 48,
    backgroundColor: '#0057D2',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: '#0057D2',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 15,
    elevation: 4,
  },
  whatsappText: {
    color: '#F9F8FF',
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '700',
  },
  section: { gap: 24 },
  sectionTitle: { color: '#2C3435', fontSize: 20, lineHeight: 28, fontWeight: '700', paddingHorizontal: 4 },
  stepsWrap: { gap: 16, position: 'relative' },
  progressLine: {
    position: 'absolute',
    width: 2,
    left: 28,
    top: 40,
    bottom: 40,
    backgroundColor: 'rgba(0,87,210,0.2)',
  },
  stepCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(171,179,180,0.05)',
    padding: 16,
    flexDirection: 'row',
    gap: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  stepIconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBody: { flex: 1, justifyContent: 'center' },
  stepTag: { borderRadius: 999, paddingVertical: 2, paddingHorizontal: 8, alignSelf: 'flex-start' },
  stepTagText: { fontSize: 10, lineHeight: 15, textTransform: 'uppercase', letterSpacing: 1, fontWeight: '700' },
  stepTitle: { marginTop: 4, color: '#2C3435', fontSize: 16, lineHeight: 24, fontWeight: '700' },
  stepDesc: { marginTop: 4, color: '#586161', fontSize: 14, lineHeight: 18 },
  statsCard: {
    minHeight: 106,
    borderRadius: 48,
    borderWidth: 1,
    borderColor: 'rgba(0,109,71,0.1)',
    backgroundColor: 'rgba(126,253,190,0.2)',
    paddingHorizontal: 24,
    paddingVertical: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  statsLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1, minWidth: 0 },
  statsIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  statsTitle: { color: '#004B30', fontSize: 16, lineHeight: 24, fontWeight: '700' },
  statsSub: { color: 'rgba(0,75,48,0.8)', fontSize: 12, lineHeight: 16, marginTop: 2 },
  statsMeta: { color: 'rgba(0,75,48,0.55)', fontSize: 11, lineHeight: 15, marginTop: 4, fontWeight: '600' },
  statsRight: { alignItems: 'flex-end' },
  statsAmount: { color: '#004B30', fontSize: 28 / 1.5556, lineHeight: 28, fontWeight: '800' },
  statsCaption: {
    color: 'rgba(0,75,48,0.6)',
    fontSize: 10,
    lineHeight: 15,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    fontWeight: '700',
  },
  termsRow: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(171,179,180,0.15)',
    paddingTop: 16,
    minHeight: 57,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  termsText: { color: '#586161', fontSize: 16, lineHeight: 24, fontWeight: '500' },
});
