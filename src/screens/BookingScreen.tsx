import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  NativeModules,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { validateCoupon, type ValidateCouponResponse } from '../api/coupon';
import { createBooking } from '../api/booking';
import { createCashfreeOrder } from '../api/payment';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';

import { addUserAddress, fetchUserAddresses, formatAddressOneLine, selectUserAddress, type UserAddress } from '../api/user';
import { RootStackParamList } from '../navigation/types';
import { isCashfreeNativeAvailable, launchCashfreeWebCheckout } from '../payments/cashfreeWeb';
import { getSession } from '../store/session';
import { getNextBookingDays, monthYearLabel } from '../utils/bookingDates';
import { formatRupeeInr } from '../utils/price';

type Props = NativeStackScreenProps<RootStackParamList, 'Booking'>;

type PayKind = 'upi' | 'card' | 'cod';
type UpiApp = 'phonepe' | 'gpay' | 'paytm';

const UPI_APPS: { id: UpiApp; label: string; short: string; bg: string }[] = [
  { id: 'phonepe', label: 'PhonePe', short: 'Pe', bg: '#5F259F' },
  { id: 'gpay', label: 'Google Pay', short: 'G', bg: '#1A73E8' },
  { id: 'paytm', label: 'Paytm', short: 'P', bg: '#012B72' },
];

function Radio({ on }: { on: boolean }) {
  return (
    <View style={styles.radioOuter}>
      {on ? <View style={styles.radioInner} /> : null}
    </View>
  );
}

export function BookingScreen({ navigation, route }: Props) {
  const p = route.params;
  const serviceLineTitle = p?.serviceTitle ?? 'Deep Home Cleaning (38HK)';
  const basePrice = p?.basePrice ?? 4999;
  const totalPrice = p?.totalPrice ?? 5697.82;
  const addonsExtra =
    p?.totalPrice != null && p?.basePrice != null ? Math.max(0, p.totalPrice - p.basePrice) : 0;

  const payTotal = appliedCoupon?.newTotal ?? totalPrice;
  const subtotalBeforeDiscount = totalPrice;

  useEffect(() => {
    setAppliedCoupon(null);
    setCouponErr(null);
  }, [totalPrice]);

  const bookingDays = useMemo(() => getNextBookingDays(10), []);
  const [selectedDate, setSelectedDate] = useState(() => bookingDays[0]?.id ?? '');
  const [selectedTime, setSelectedTime] = useState('09:00\nAM');
  const [payKind, setPayKind] = useState<PayKind>('upi');
  const [upiApp, setUpiApp] = useState<UpiApp>('phonepe');

  const [token, setToken] = useState<string | null>(null);
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressErr, setAddressErr] = useState<string | null>(null);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addSaving, setAddSaving] = useState(false);
  const [formLabel, setFormLabel] = useState('Home');
  const [formLine1, setFormLine1] = useState('');
  const [formLine2, setFormLine2] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formPin, setFormPin] = useState('');
  const [formDefault, setFormDefault] = useState(true);

  const [submitting, setSubmitting] = useState(false);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<ValidateCouponResponse | null>(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponErr, setCouponErr] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (!NativeModules.CashfreePgApi || !NativeModules.CashfreeEventEmitter) return;
      void import('react-native-cashfree-pg-sdk')
        .then((m) => {
          try {
            m.CFPaymentGatewayService.removeCallback();
          } catch {
            /* ignore */
          }
        })
        .catch(() => {});
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const s = await getSession();
      if (!cancelled) setToken(s?.token ?? null);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const loadAddresses = useCallback(async () => {
    if (!token) {
      setAddresses([]);
      setSelectedAddressId(null);
      return;
    }
    setAddressLoading(true);
    setAddressErr(null);
    try {
      const { addresses: list } = await fetchUserAddresses(token);
      setAddresses(list);
    } catch (e) {
      setAddressErr(e instanceof Error ? e.message : 'Could not load addresses');
      setAddresses([]);
    } finally {
      setAddressLoading(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void loadAddresses();
    }, [loadAddresses])
  );

  useEffect(() => {
    if (!addresses.length) {
      setSelectedAddressId(null);
      return;
    }
    setSelectedAddressId((id) => {
      if (id && addresses.some((a) => a._id === id)) return id;
      const def = addresses.find((a) => a.isDefault) || addresses[0];
      return def._id;
    });
  }, [addresses]);

  const selectedAddr = addresses.find((a) => a._id === selectedAddressId);
  const scheduleMonthLabel = monthYearLabel(selectedDate || bookingDays[0]?.id || '');

  const onSelectAddressCard = async (addr: UserAddress) => {
    setSelectedAddressId(addr._id);
    if (!token || addresses.length < 2 || addr.isDefault) return;
    try {
      const { addresses: next } = await selectUserAddress(token, addr._id);
      setAddresses(next);
    } catch {
      /* keep local selection */
    }
  };

  const resetForm = () => {
    setFormLabel('Home');
    setFormLine1('');
    setFormLine2('');
    setFormCity('');
    setFormState('');
    setFormPin('');
    setFormDefault(true);
  };

  const submitNewAddress = async () => {
    if (!token) {
      Alert.alert('Login required', 'Please log in to save an address.');
      return;
    }
    if (!formLine1.trim()) {
      Alert.alert('Required', 'Please enter address line 1.');
      return;
    }
    setAddSaving(true);
    try {
      const { addresses: next } = await addUserAddress(token, {
        label: formLabel.trim() || 'Home',
        line1: formLine1.trim(),
        line2: formLine2.trim(),
        city: formCity.trim(),
        state: formState.trim(),
        pincode: formPin.trim(),
        setAsDefault: formDefault,
      });
      setAddresses(next);
      const pick = next.find((a) => a.isDefault) || next[next.length - 1];
      if (pick) setSelectedAddressId(pick._id);
      setAddOpen(false);
      resetForm();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');
    } finally {
      setAddSaving(false);
    }
  };

  const headerLocationText = selectedAddr
    ? [selectedAddr.city, selectedAddr.state].filter(Boolean).join(', ') || formatAddressOneLine(selectedAddr).slice(0, 28)
    : 'Add service address';

  const applyCouponPress = async () => {
    const code = couponInput.trim();
    if (!code) {
      Alert.alert('Coupon', 'Enter a coupon code.');
      return;
    }
    if (!token) {
      Alert.alert('Login required', 'Log in to apply a coupon.');
      return;
    }
    setCouponErr(null);
    setCouponLoading(true);
    try {
      const res = await validateCoupon(code, subtotalBeforeDiscount);
      setAppliedCoupon(res);
      setCouponInput(res.code);
    } catch (e) {
      setAppliedCoupon(null);
      setCouponErr(e instanceof Error ? e.message : 'Invalid coupon');
    } finally {
      setCouponLoading(false);
    }
  };

  const handlePayPress = async () => {
    try {
    if (!token) {
      Alert.alert('Login required', 'Please log in to place a booking.');
      return;
    }
    if (!selectedAddr) {
      Alert.alert('Address required', 'Add or select a service address.');
      return;
    }
    if (submitting) return;

    const timeNorm = selectedTime.replace(/\n/g, ' ').trim();
    const addressPayload = {
      label: selectedAddr.label,
      line1: selectedAddr.line1,
      line2: selectedAddr.line2,
      city: selectedAddr.city,
      state: selectedAddr.state,
      pincode: selectedAddr.pincode,
      ...(typeof selectedAddr.lat === 'number' ? { lat: selectedAddr.lat } : {}),
      ...(typeof selectedAddr.lng === 'number' ? { lng: selectedAddr.lng } : {}),
    };

    const baseBooking = {
      service: serviceLineTitle,
      price: Number(payTotal.toFixed(2)),
      date: selectedDate,
      time: timeNorm,
      address: addressPayload,
      ...(appliedCoupon
        ? {
            couponCode: appliedCoupon.code,
            subtotalBeforeDiscount: Number(subtotalBeforeDiscount.toFixed(2)),
          }
        : {}),
    };

    if (payKind === 'cod') {
      setSubmitting(true);
      try {
        const { booking } = await createBooking(token, { ...baseBooking, paymentMode: 'cod' });
        navigation.navigate('Confirmation', { booking });
      } catch (e) {
        Alert.alert('Could not book', e instanceof Error ? e.message : 'Try again');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (!isCashfreeNativeAvailable()) {
      Alert.alert(
        'Development build required',
        'Online payments need Cashfree in a native app build (expo prebuild → expo run:ios / run:android). Expo Go does not ship the Cashfree native module. Use Cash on delivery here, or install a dev build.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const order = await createCashfreeOrder(token, {
        order_amount: Number(payTotal.toFixed(2)),
        order_note: serviceLineTitle,
      });

      await launchCashfreeWebCheckout({
        paymentSessionId: order.payment_session_id,
        orderId: order.order_id,
        environment: order.environment,
        onVerify: async (orderID) => {
          setSubmitting(true);
          try {
            const { booking } = await createBooking(token, {
              ...baseBooking,
              paymentMode: 'online',
              cashfreeOrderId: orderID,
            });
            navigation.navigate('Confirmation', { booking });
          } catch (e) {
            Alert.alert('Booking failed', e instanceof Error ? e.message : 'Try again');
          } finally {
            setSubmitting(false);
          }
        },
        onError: (msg) => {
          setSubmitting(false);
          Alert.alert('Payment failed', msg);
        },
      });
    } catch (e) {
      Alert.alert('Payment setup failed', e instanceof Error ? e.message : 'Try again');
    } finally {
      setSubmitting(false);
    }
    } catch (unexpected) {
      setSubmitting(false);
      Alert.alert(
        'Something went wrong',
        unexpected instanceof Error ? unexpected.message : 'Try again.'
      );
    }
  };

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Pressable onPress={() => navigation.goBack()} style={styles.iconBtn}>
            <Ionicons name="arrow-back" size={16} color="#64748B" />
          </Pressable>
          <Text style={styles.headerTitle}>CleanSwift</Text>
        </View>
        <View style={styles.headerLocation}>
          <Ionicons name="location-outline" size={16} color="#1D4ED8" />
          <Text style={styles.headerLocationText} numberOfLines={1}>
            {headerLocationText}
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingHorizontal: 24, paddingTop: 32, paddingBottom: 132, gap: 48 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.progressWrap}>
          <View style={styles.progressLabels}>
            <Text style={styles.progressActiveLabel}>STEP 02 OF 03</Text>
            <Text style={styles.progressLabel}>CONFIRM DETAILS</Text>
          </View>
          <View style={styles.progressTrack}>
            <View style={styles.progressFill} />
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Schedule Service</Text>
            <Text style={styles.sectionLink}>{scheduleMonthLabel}</Text>
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              {bookingDays.map((d) => (
                <Pressable
                  key={d.id}
                  onPress={() => setSelectedDate(d.id)}
                  style={[styles.datePill, selectedDate === d.id && styles.dateActive]}
                >
                  <Text style={[styles.dateDay, selectedDate === d.id && styles.dateTextActive]}>{d.day}</Text>
                  <Text style={[styles.dateNum, selectedDate === d.id && styles.dateTextActive]}>{d.date}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
          <View style={styles.timeRow}>
            {['09:00\nAM', '12:00 PM', '03:00 PM', '08:00 PM'].map((t) => (
              <Pressable key={t} onPress={() => setSelectedTime(t)} style={[styles.timePill, selectedTime === t && styles.timeActive]}>
                <Text style={[styles.timeText, selectedTime === t && styles.timeTextActive]}>{t}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <View style={styles.sectionHead}>
            <Text style={styles.sectionTitle}>Service Address</Text>
            <Pressable
              style={styles.addNewRow}
              onPress={() => {
                if (!token) {
                  Alert.alert('Login required', 'Log in to save and manage addresses.');
                  return;
                }
                resetForm();
                setAddOpen(true);
              }}
            >
              <Ionicons name="add" size={12} color="#0057D2" />
              <Text style={styles.addNew}>Add New</Text>
            </Pressable>
          </View>

          {!token ? (
            <Text style={styles.addrHint}>Log in to load your saved addresses from your account.</Text>
          ) : null}
          {addressLoading ? (
            <ActivityIndicator color="#0057D2" style={{ marginVertical: 16 }} />
          ) : null}
          {addressErr ? <Text style={styles.addrErr}>{addressErr}</Text> : null}

          {token && !addressLoading && addresses.length === 0 ? (
            <Text style={styles.addrHint}>No saved address yet. Tap Add New to create one.</Text>
          ) : null}

          {addresses.map((addr) => {
            const selected = selectedAddressId === addr._id;
            return (
              <Pressable
                key={addr._id}
                onPress={() => void onSelectAddressCard(addr)}
                style={[styles.addressSelected, !selected && styles.addressCardInactive]}
              >
                <View style={selected ? styles.addressIconBlue : styles.addressIconGray}>
                  <Ionicons
                    name={addr.label?.toLowerCase().includes('office') ? 'business-outline' : 'home-outline'}
                    size={16}
                    color={selected ? '#0057D2' : '#586161'}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <View style={styles.addressTopRow}>
                    <Text style={styles.addressTitle}>{addr.label || 'Home'}</Text>
                    {addr.isDefault ? <Text style={styles.defaultTag}>DEFAULT</Text> : null}
                  </View>
                  <Text style={styles.addressText}>{formatAddressOneLine(addr)}</Text>
                </View>
                {selected ? <Ionicons name="checkmark-circle" size={22} color="#0057D2" /> : null}
              </Pressable>
            );
          })}
        </View>

        <View style={styles.couponCard}>
          <View style={styles.couponLeft}>
            <View style={styles.couponIconCircle}>
              <Ionicons name="pricetag" size={18} color="#003A5B" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.couponTitle}>Apply coupon</Text>
              <TextInput
                style={styles.couponInput}
                value={couponInput}
                onChangeText={(t) => {
                  setCouponInput(t.toUpperCase());
                  setCouponErr(null);
                }}
                placeholder="CODE"
                placeholderTextColor="#94A3B8"
                autoCapitalize="characters"
                editable={!!token}
              />
              {couponErr ? <Text style={styles.couponErrText}>{couponErr}</Text> : null}
              {appliedCoupon ? (
                <Text style={styles.couponOk}>
                  Saved {formatRupeeInr(appliedCoupon.discountAmount)} · New total{' '}
                  {formatRupeeInr(appliedCoupon.newTotal)}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={{ gap: 8 }}>
            <Pressable
              style={[styles.apply, (!token || couponLoading) && { opacity: 0.5 }]}
              disabled={!token || couponLoading}
              onPress={() => void applyCouponPress()}
            >
              {couponLoading ? <ActivityIndicator color="#0057D2" size="small" /> : <Text style={styles.applyText}>Apply</Text>}
            </Pressable>
            {appliedCoupon ? (
              <Pressable
                onPress={() => {
                  setAppliedCoupon(null);
                  setCouponErr(null);
                }}
              >
                <Text style={styles.couponClear}>Remove</Text>
              </Pressable>
            ) : null}
          </View>
        </View>

        <View style={styles.sectionBlock}>
          <Text style={styles.sectionTitle}>Payment options</Text>
          <Text style={styles.payIntro}>UPI apps, card, or cash on delivery — pick one option below.</Text>

          <View style={styles.payCard}>
            <View style={styles.payCardHead}>
              <Text style={styles.payCardHeadText}>UPI</Text>
              <Radio on={payKind === 'upi'} />
            </View>
            <Text style={styles.paySub}>Pay with any UPI app</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.upiRow}>
              {UPI_APPS.map((app) => {
                const sel = payKind === 'upi' && upiApp === app.id;
                return (
                  <Pressable
                    key={app.id}
                    onPress={() => {
                      setPayKind('upi');
                      setUpiApp(app.id);
                    }}
                    style={[styles.upiPill, { backgroundColor: app.bg }, sel && styles.upiPillRing]}
                  >
                    <Text style={styles.upiPillLetter}>{app.short}</Text>
                    <Text style={styles.upiPillLabel} numberOfLines={1}>
                      {app.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <Pressable
            style={[styles.payRowCard, payKind === 'card' && styles.payRowCardOn]}
            onPress={() => setPayKind('card')}
          >
            <View style={styles.payRowLeft}>
              <View style={styles.payRowIconWrap}>
                <Ionicons name="card-outline" size={22} color="#0057D2" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.payRowTitle}>Credit / Debit card</Text>
                <Text style={styles.payRowSub}>Visa, Mastercard, RuPay, Amex</Text>
              </View>
            </View>
            <Radio on={payKind === 'card'} />
          </Pressable>

          <Pressable
            style={[styles.payRowCard, payKind === 'cod' && styles.payRowCardOn]}
            onPress={() => setPayKind('cod')}
          >
            <View style={styles.payRowLeft}>
              <View style={[styles.payRowIconWrap, { backgroundColor: '#E8F5E9' }]}>
                <Ionicons name="cash-outline" size={22} color="#2E7D32" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.payRowTitle}>Cash on delivery</Text>
                <Text style={styles.payRowSub}>Pay when the professional arrives</Text>
              </View>
            </View>
            <Radio on={payKind === 'cod'} />
          </Pressable>
        </View>

        <View style={styles.bill}>
          <Text style={styles.billTitle}>Price Details</Text>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>{serviceLineTitle}</Text>
            <Text style={styles.billValue}>{formatRupeeInr(basePrice)}</Text>
          </View>
          {addonsExtra > 0 ? (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Add-ons</Text>
              <Text style={styles.billValue}>{formatRupeeInr(addonsExtra)}</Text>
            </View>
          ) : null}
          {appliedCoupon ? (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Coupon ({appliedCoupon.code})</Text>
              <Text style={[styles.billValue, { color: '#006D47' }]}>-{formatRupeeInr(appliedCoupon.discountAmount)}</Text>
            </View>
          ) : null}
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>G&amp;T (18%)</Text>
            <Text style={styles.billValue}>—</Text>
          </View>
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Service Fee</Text>
            <Text style={styles.billValue}>—</Text>
          </View>
          <View style={styles.totalRow}>
            <View>
              <Text style={styles.totalLabel}>TOTAL AMOUNT</Text>
              <Text style={styles.totalPrice}>{formatRupeeInr(payTotal)}</Text>
            </View>
          </View>
        </View>
      </ScrollView>

      <View style={styles.bottomBar}>
        <View>
          <Text style={styles.payableLabel}>TOTAL PAYABLE</Text>
          <Text style={styles.payableValue}>{formatRupeeInr(payTotal)}</Text>
        </View>
        <Pressable
          style={[styles.payBtn, submitting && { opacity: 0.75 }]}
          disabled={submitting}
          onPress={() => void handlePayPress()}
        >
          {submitting ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              <Text style={styles.payBtnText}>
                {payKind === 'cod' ? 'Place order' : `Pay ${formatRupeeInr(payTotal)}`}
              </Text>
              <Ionicons name="chevron-forward" size={12} color="#fff" />
            </>
          )}
        </Pressable>
      </View>

      <Modal visible={addOpen} animationType="slide" transparent onRequestClose={() => setAddOpen(false)}>
        <View style={styles.modalRoot}>
          <Pressable style={StyleSheet.absoluteFillObject} onPress={() => setAddOpen(false)} />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.modalKb}
          >
          <View style={styles.modalCard}>
            <View style={styles.modalHead}>
              <Text style={styles.modalTitle}>New address</Text>
              <Pressable onPress={() => setAddOpen(false)} hitSlop={12}>
                <Ionicons name="close" size={22} color="#64748B" />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
              <Text style={styles.fieldLbl}>Label</Text>
              <TextInput
                style={styles.fieldInp}
                value={formLabel}
                onChangeText={setFormLabel}
                placeholder="Home, Office…"
                placeholderTextColor="#94A3B8"
              />
              <Text style={styles.fieldLbl}>Address line 1 *</Text>
              <TextInput
                style={styles.fieldInp}
                value={formLine1}
                onChangeText={setFormLine1}
                placeholder="House / flat, street"
                placeholderTextColor="#94A3B8"
              />
              <Text style={styles.fieldLbl}>Address line 2</Text>
              <TextInput
                style={styles.fieldInp}
                value={formLine2}
                onChangeText={setFormLine2}
                placeholder="Landmark (optional)"
                placeholderTextColor="#94A3B8"
              />
              <Text style={styles.fieldLbl}>City</Text>
              <TextInput
                style={styles.fieldInp}
                value={formCity}
                onChangeText={setFormCity}
                placeholder="City"
                placeholderTextColor="#94A3B8"
              />
              <Text style={styles.fieldLbl}>State</Text>
              <TextInput
                style={styles.fieldInp}
                value={formState}
                onChangeText={setFormState}
                placeholder="State"
                placeholderTextColor="#94A3B8"
              />
              <Text style={styles.fieldLbl}>PIN code</Text>
              <TextInput
                style={styles.fieldInp}
                value={formPin}
                onChangeText={setFormPin}
                placeholder="560001"
                keyboardType="number-pad"
                placeholderTextColor="#94A3B8"
              />
              <Pressable style={styles.checkRow} onPress={() => setFormDefault((v) => !v)}>
                <Ionicons name={formDefault ? 'checkmark-circle' : 'ellipse-outline'} size={22} color="#0057D2" />
                <Text style={styles.checkLbl}>Set as default address</Text>
              </Pressable>
              <Pressable
                style={[styles.saveAddrBtn, addSaving && { opacity: 0.7 }]}
                disabled={addSaving}
                onPress={() => void submitNewAddress()}
              >
                {addSaving ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.saveAddrBtnTxt}>Save address</Text>
                )}
              </Pressable>
            </ScrollView>
          </View>
          </KeyboardAvoidingView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  header: {
    height: 64,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 24,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBtn: { width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#1D4ED8', fontSize: 20, fontWeight: '700', letterSpacing: -0.5 },
  headerLocation: { flexDirection: 'row', alignItems: 'center', gap: 8, maxWidth: '46%' },
  headerLocationText: { color: '#2C3435', fontSize: 14, fontWeight: '600' },
  progressWrap: { gap: 16 },
  progressLabels: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 8 },
  progressActiveLabel: { color: '#006D47', fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  progressLabel: { color: '#586161', fontSize: 12, fontWeight: '700', letterSpacing: 1.2 },
  progressTrack: { height: 8, borderRadius: 9999, backgroundColor: '#DCE4E5', overflow: 'hidden' },
  progressFill: { width: '66%', height: '100%', backgroundColor: '#7EFDBE' },
  sectionBlock: { gap: 24 },
  sectionHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  sectionTitle: { color: '#2C3435', fontSize: 24, fontWeight: '700', letterSpacing: -0.6 },
  sectionLink: { color: '#006499', fontSize: 14, fontWeight: '500' },
  datePill: {
    width: 64,
    height: 80,
    borderRadius: 48,
    backgroundColor: '#F0F4F4',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
  },
  dateActive: { backgroundColor: '#0057D2' },
  dateDay: { color: '#586161', fontWeight: '700', fontSize: 10, textTransform: 'uppercase' },
  dateNum: { color: '#2C3435', fontWeight: '700', fontSize: 18, lineHeight: 28 },
  dateTextActive: { color: '#FFFFFF' },
  timeRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  timePill: {
    minWidth: 106,
    minHeight: 44,
    borderRadius: 9999,
    backgroundColor: '#E3E9EA',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    gap: 6,
  },
  timeActive: { backgroundColor: '#0057D2', minHeight: 64 },
  timeText: { color: '#586161', fontWeight: '600', fontSize: 14, textAlign: 'center' },
  timeTextActive: { color: '#F9F8FF' },
  addNewRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  addNew: { color: '#0057D2', fontWeight: '700', fontSize: 14 },
  addrHint: { color: '#586161', fontSize: 14, lineHeight: 20 },
  addrErr: { color: '#AC3434', fontSize: 13, marginBottom: 8 },
  addressSelected: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    minHeight: 96,
    padding: 20,
    flexDirection: 'row',
    gap: 16,
    borderWidth: 2,
    borderColor: '#0057D2',
    alignItems: 'center',
    marginBottom: 12,
  },
  addressCardInactive: {
    borderColor: 'transparent',
    backgroundColor: '#F0F4F4',
  },
  addressIconBlue: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#A9C0FF', alignItems: 'center', justifyContent: 'center' },
  addressIconGray: { width: 48, height: 48, borderRadius: 24, backgroundColor: '#DCE4E5', alignItems: 'center', justifyContent: 'center' },
  addressTopRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  addressTitle: { color: '#2C3435', fontSize: 16, fontWeight: '700' },
  defaultTag: { backgroundColor: '#7EFDBE', color: '#00603E', fontSize: 10, fontWeight: '800', paddingHorizontal: 8, paddingVertical: 2, borderRadius: 9999 },
  addressText: { color: '#586161', marginTop: 2, fontSize: 14, lineHeight: 23 },
  couponCard: {
    backgroundColor: 'rgba(115,191,255,0.1)',
    borderWidth: 1,
    borderColor: 'rgba(115,191,255,0.2)',
    borderRadius: 16,
    minHeight: 106,
    padding: 24,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 16,
  },
  couponLeft: { flexDirection: 'row', alignItems: 'flex-start', gap: 16, flex: 1 },
  couponIconCircle: { width: 40, height: 40, borderRadius: 20, backgroundColor: '#73BFFF', alignItems: 'center', justifyContent: 'center' },
  couponTitle: { color: '#003A5B', fontSize: 16, fontWeight: '700' },
  couponInput: {
    marginTop: 8,
    borderWidth: 1,
    borderColor: 'rgba(0,54,91,0.2)',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    fontWeight: '700',
    color: '#003A5B',
    backgroundColor: '#FFFFFF',
  },
  couponErrText: { marginTop: 6, fontSize: 12, color: '#AC3434' },
  couponOk: { marginTop: 6, fontSize: 12, color: '#006D47', fontWeight: '600' },
  couponClear: { fontSize: 12, fontWeight: '700', color: '#0057D2', textAlign: 'center' },
  couponDesc: { color: '#004369', fontSize: 12, lineHeight: 16 },
  apply: { minWidth: 88, height: 40, borderRadius: 48, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 12 },
  applyText: { color: '#0057D2', fontSize: 14, fontWeight: '700' },
  payIntro: { color: '#64748B', fontSize: 13, lineHeight: 18, marginTop: -12 },
  payCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E9EFEF',
    marginBottom: 12,
  },
  payCardHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  payCardHeadText: { fontSize: 16, fontWeight: '800', color: '#2C3435' },
  paySub: { color: '#64748B', fontSize: 13, marginTop: 4, marginBottom: 12 },
  upiRow: { flexDirection: 'row', gap: 10, paddingVertical: 4 },
  upiPill: {
    minWidth: 106,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  upiPillRing: {
    borderWidth: 3,
    borderColor: '#FDE047',
  },
  upiPillLetter: { color: '#FFFFFF', fontSize: 18, fontWeight: '900' },
  upiPillLabel: { color: 'rgba(255,255,255,0.95)', fontSize: 11, fontWeight: '700' },
  payRowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E9EFEF',
    marginBottom: 12,
  },
  payRowCardOn: { borderColor: '#0057D2', borderWidth: 2, backgroundColor: 'rgba(0,87,210,0.04)' },
  payRowLeft: { flexDirection: 'row', alignItems: 'center', gap: 14, flex: 1 },
  payRowIconWrap: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  payRowTitle: { fontSize: 16, fontWeight: '700', color: '#2C3435' },
  payRowSub: { fontSize: 12, color: '#64748B', marginTop: 2 },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0057D2',
  },
  bill: { borderRadius: 16, backgroundColor: '#F0F4F4', padding: 24, gap: 16 },
  billTitle: { fontWeight: '700', color: '#2C3435', fontSize: 18, lineHeight: 28 },
  billRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  billLabel: { color: '#586161', fontSize: 14 },
  billValue: { color: '#2C3435', fontSize: 14, fontWeight: '600' },
  totalRow: {
    marginTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(171,179,180,0.2)',
    paddingTop: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  totalLabel: { color: '#586161', fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  totalPrice: { color: '#2C3435', fontSize: 24, fontWeight: '800', letterSpacing: -0.6 },
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 50,
    height: 105,
    backgroundColor: 'rgba(255,255,255,0.8)',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 32,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.08,
    shadowRadius: 40,
    elevation: 24,
  },
  payableLabel: { color: '#586161', fontSize: 10, fontWeight: '700', textTransform: 'uppercase' },
  payableValue: { color: '#0057D2', fontSize: 20, fontWeight: '800' },
  payBtn: {
    width: 210,
    height: 56,
    borderRadius: 48,
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 12,
    shadowColor: '#0057D2',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 15,
    elevation: 8,
  },
  payBtnText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  modalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.45)' },
  modalKb: { width: '100%' },
  modalCard: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 36,
    maxHeight: '88%',
  },
  modalHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modalTitle: { fontSize: 20, fontWeight: '800', color: '#2C3435' },
  fieldLbl: { fontSize: 12, fontWeight: '700', color: '#586161', marginBottom: 6, marginTop: 12 },
  fieldInp: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: Platform.OS === 'ios' ? 14 : 10,
    fontSize: 16,
    color: '#2C3435',
    backgroundColor: '#FAFAFA',
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  checkLbl: { fontSize: 15, color: '#2C3435', fontWeight: '600' },
  saveAddrBtn: {
    marginTop: 24,
    backgroundColor: '#0057D2',
    borderRadius: 48,
    paddingVertical: 16,
    alignItems: 'center',
  },
  saveAddrBtnTxt: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
