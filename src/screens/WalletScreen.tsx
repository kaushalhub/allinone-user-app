import { Ionicons } from '@expo/vector-icons';
import type { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import type { CompositeNavigationProp } from '@react-navigation/native';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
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

import { fetchWalletBalance, fetchWalletTransactions, type WalletTransactionRecord } from '../api/wallet';
import type { RootStackParamList, TabParamList } from '../navigation/types';
import { getSession } from '../store/session';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { formatRupeeInr } from '../utils/price';

type WalletNav = CompositeNavigationProp<
  BottomTabNavigationProp<TabParamList, 'Wallet'>,
  NativeStackNavigationProp<RootStackParamList>
>;

function formatTxTitle(reason: string): string {
  const r = String(reason || '').toLowerCase();
  if (r === 'referral') return 'Referral reward';
  if (r === 'cashback') return 'Cashback';
  if (r === 'top_up' || r === 'topup') return 'Added to wallet';
  if (r === 'booking' || r === 'service' || r === 'payment') return 'Booking payment';
  return String(reason || 'Transaction')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatTxWhen(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
}

export function WalletScreen() {
  const navigation = useNavigation<WalletNav>();
  const insets = useSafeAreaInsets();
  const { locationLabel } = useCurrentLocation();

  const [balance, setBalance] = useState(0);
  const [transactions, setTransactions] = useState<WalletTransactionRecord[]>([]);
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
        setBalance(0);
        setTransactions([]);
        return;
      }
      setLoggedIn(true);
      const [w, t] = await Promise.all([
        fetchWalletBalance(session.token),
        fetchWalletTransactions(session.token),
      ]);
      setBalance(Number(w.wallet) || 0);
      setTransactions(t.transactions ?? []);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load wallet');
      setBalance(0);
      setTransactions([]);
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

  const { referralTotal, otherCreditTotal } = useMemo(() => {
    let refSum = 0;
    let other = 0;
    for (const tx of transactions) {
      if (tx.type !== 'credit') continue;
      if (tx.reason === 'referral') refSum += tx.amount;
      else other += tx.amount;
    }
    return { referralTotal: refSum, otherCreditTotal: other };
  }, [transactions]);

  const recentTx = useMemo(() => transactions.slice(0, 15), [transactions]);
  const scrollBottomPad = Math.max(24, 12 + insets.bottom);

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
        {!loggedIn && !loading ? (
          <View style={styles.guestBox}>
            <Text style={styles.guestTitle}>Sign in to use your wallet</Text>
            <Text style={styles.guestSub}>Balance and rewards will appear here after you log in.</Text>
            <Pressable style={styles.loginCta} onPress={() => navigation.navigate('Login')}>
              <Text style={styles.loginCtaText}>Log in</Text>
            </Pressable>
          </View>
        ) : null}

        {loading && loggedIn ? <ActivityIndicator style={styles.spinner} color="#0057D2" /> : null}
        {err ? <Text style={styles.err}>{err}</Text> : null}

        {loggedIn && !loading ? (
          <>
            <View style={styles.balanceCard}>
              <View style={styles.balanceGlowRight} />
              <View style={styles.balanceGlowLeft} />
              <Text style={styles.balanceLabel}>AVAILABLE BALANCE</Text>
              <Text style={styles.balanceAmount}>{formatRupeeInr(balance)}</Text>
            </View>

            <View style={styles.earningsGrid}>
              <View style={styles.earningsCard}>
                <View style={styles.earningsTop}>
                  <View style={styles.greenIconWrap}>
                    <Ionicons name="people-outline" size={18} color="#006D47" />
                  </View>
                </View>
                <Text style={styles.earningsLabel}>Referral earnings</Text>
                <Text style={styles.earningsValue}>{formatRupeeInr(referralTotal)}</Text>
              </View>

              <View style={styles.earningsCard}>
                <View style={styles.blueIconWrap}>
                  <Ionicons name="wallet-outline" size={18} color="#006499" />
                </View>
                <Text style={styles.earningsLabel}>Other credits</Text>
                <Text style={styles.earningsValue}>{formatRupeeInr(otherCreditTotal)}</Text>
              </View>
            </View>

            <Pressable
              style={styles.inviteCard}
              onPress={() => navigation.navigate('Profile', { screen: 'Referral' })}
            >
              <View style={styles.inviteShade} />
              <View style={{ flex: 1 }}>
                <Text style={styles.inviteTitle}>Invite & Earn</Text>
                <Text style={styles.inviteText}>Share CleanSwift with friends and earn wallet rewards.</Text>
                <View style={styles.referRow}>
                  <Text style={styles.referText}>Refer Now</Text>
                  <Ionicons name="arrow-forward" size={10} color="#006D47" />
                </View>
              </View>
              <View style={styles.inviteIconCircle}>
                <Ionicons name="megaphone-outline" size={24} color="#006D47" />
              </View>
            </Pressable>

            <View style={styles.transactionsSection}>
              <View style={styles.sectionHead}>
                <Text style={styles.sectionTitle}>Recent transactions</Text>
              </View>

              {recentTx.length === 0 ? (
                <Text style={styles.noTx}>No transactions yet.</Text>
              ) : (
                recentTx.map((tx) => {
                  const credit = tx.type === 'credit';
                  return (
                    <View key={tx._id} style={styles.transactionItem}>
                      <View style={styles.txLeft}>
                        <View style={credit ? styles.txIconWrapGreen : styles.txIconWrap}>
                          <Ionicons
                            name={credit ? 'add-circle-outline' : 'remove-circle-outline'}
                            size={20}
                            color={credit ? '#006D47' : '#AC3434'}
                          />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.txTitle} numberOfLines={1}>
                            {formatTxTitle(tx.reason)}
                          </Text>
                          <Text style={styles.txSub}>{formatTxWhen(tx.createdAt)}</Text>
                        </View>
                      </View>
                      <View>
                        <Text style={credit ? styles.txAmountGreen : styles.txAmount}>
                          {credit ? '+ ' : '- '}
                          {formatRupeeInr(tx.amount)}
                        </Text>
                        <Text style={styles.txType}>{credit ? 'CREDIT' : 'DEBIT'}</Text>
                      </View>
                    </View>
                  );
                })
              )}
            </View>
          </>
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
  content: { paddingHorizontal: 24, paddingTop: 24, gap: 32 },
  spinner: { marginVertical: 24 },
  err: { color: '#AC3434', fontSize: 14 },
  guestBox: { gap: 8, paddingVertical: 8 },
  guestTitle: { fontSize: 18, fontWeight: '700', color: '#2C3435' },
  guestSub: { fontSize: 14, color: '#586161', lineHeight: 20 },
  loginCta: {
    marginTop: 12,
    alignSelf: 'flex-start',
    backgroundColor: '#0057D2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 9999,
  },
  loginCtaText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  balanceCard: {
    minHeight: 136,
    borderRadius: 48,
    backgroundColor: '#0057D2',
    padding: 32,
    overflow: 'hidden',
    shadowColor: '#0057D2',
    shadowOffset: { width: 0, height: 32 },
    shadowOpacity: 0.25,
    shadowRadius: 64,
    elevation: 8,
  },
  balanceGlowRight: { position: 'absolute', width: 192, height: 192, borderRadius: 96, right: -48, top: -48, backgroundColor: 'rgba(255,255,255,0.1)' },
  balanceGlowLeft: { position: 'absolute', width: 128, height: 128, borderRadius: 64, left: -32, bottom: -32, backgroundColor: 'rgba(126,253,190,0.2)' },
  balanceLabel: { color: 'rgba(249,248,255,0.7)', fontSize: 14, fontWeight: '400', letterSpacing: 1.4, textTransform: 'uppercase' },
  balanceAmount: { color: '#F9F8FF', fontSize: 48, lineHeight: 48, fontWeight: '800', marginTop: 4, letterSpacing: -1.2 },
  earningsGrid: { flexDirection: 'row', gap: 16 },
  earningsCard: { flex: 1, minHeight: 128, borderRadius: 32, backgroundColor: '#F0F4F4', padding: 20, justifyContent: 'space-between' },
  earningsTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  greenIconWrap: { width: 40, height: 32, borderRadius: 32, backgroundColor: 'rgba(126,253,190,0.2)', alignItems: 'center', justifyContent: 'center' },
  blueIconWrap: { width: 36, height: 35, borderRadius: 32, backgroundColor: 'rgba(115,191,255,0.2)', alignItems: 'center', justifyContent: 'center' },
  earningsLabel: { color: '#586161', fontSize: 12, fontWeight: '500' },
  earningsValue: { color: '#2C3435', fontSize: 20, fontWeight: '700' },
  inviteCard: {
    minHeight: 142,
    borderRadius: 32,
    borderWidth: 1,
    borderColor: 'rgba(0,109,71,0.1)',
    backgroundColor: 'rgba(126,253,190,0.1)',
    padding: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    overflow: 'hidden',
  },
  inviteShade: { position: 'absolute', left: '71%', right: -16, top: 1, bottom: -2, backgroundColor: 'rgba(126,253,190,0.05)' },
  inviteTitle: { color: '#00603E', fontSize: 25 / 1.6, fontWeight: '700' },
  inviteText: { color: 'rgba(0,96,62,0.7)', fontSize: 14, lineHeight: 20, marginTop: 4, maxWidth: 210 },
  referRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  referText: { color: '#006D47', fontSize: 14, fontWeight: '700' },
  inviteIconCircle: { width: 48, height: 64, borderRadius: 9999, backgroundColor: 'rgba(126,253,190,0.3)', alignItems: 'center', justifyContent: 'center' },
  transactionsSection: { gap: 16 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { color: '#2C3435', fontSize: 20, fontWeight: '700' },
  noTx: { fontSize: 14, color: '#586161' },
  transactionItem: {
    minHeight: 80,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  txLeft: { flexDirection: 'row', alignItems: 'center', gap: 16, flex: 1, marginRight: 12 },
  txIconWrap: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#F0F4F4', alignItems: 'center', justifyContent: 'center' },
  txIconWrapGreen: { width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(126,253,190,0.2)', alignItems: 'center', justifyContent: 'center' },
  txTitle: { color: '#2C3435', fontSize: 16, fontWeight: '700' },
  txSub: { color: '#586161', fontSize: 12, marginTop: 2 },
  txAmount: { color: '#2C3435', fontSize: 16, fontWeight: '700', textAlign: 'right' },
  txAmountGreen: { color: '#006D47', fontSize: 16, fontWeight: '700', textAlign: 'right' },
  txType: { color: '#586161', fontSize: 10, fontWeight: '700', letterSpacing: -0.5, textTransform: 'uppercase', textAlign: 'right' },
});
