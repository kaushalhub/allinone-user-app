import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  addUserAddress,
  deleteUserAddress,
  fetchUserAddresses,
  formatAddressOneLine,
  selectUserAddress,
  type UserAddress,
} from '../api/user';
import { ProfileStackParamList } from '../navigation/types';
import { clearSession, getSession } from '../store/session';

type Props = NativeStackScreenProps<ProfileStackParamList, 'SavedAddresses'>;

export function SavedAddressesScreen({ navigation }: Props) {
  const insets = useSafeAreaInsets();
  const [addresses, setAddresses] = useState<UserAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [token, setToken] = useState<string | null>(null);

  const [addOpen, setAddOpen] = useState(false);
  const [addSaving, setAddSaving] = useState(false);
  const [formLabel, setFormLabel] = useState('Home');
  const [formLine1, setFormLine1] = useState('');
  const [formLine2, setFormLine2] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formPin, setFormPin] = useState('');
  const [formDefault, setFormDefault] = useState(true);

  const resetForm = () => {
    setFormLabel('Home');
    setFormLine1('');
    setFormLine2('');
    setFormCity('');
    setFormState('');
    setFormPin('');
    setFormDefault(true);
  };

  const load = useCallback(async (silent: boolean) => {
    setErr(null);
    if (!silent) setLoading(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setToken(null);
        setAddresses([]);
        return;
      }
      setToken(session.token);
      const { addresses: list } = await fetchUserAddresses(session.token);
      setAddresses(list);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load addresses');
      setAddresses([]);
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

  const onSetDefault = async (addr: UserAddress) => {
    if (!token || addr.isDefault) return;
    try {
      const { addresses: next } = await selectUserAddress(token, addr._id);
      setAddresses(next);
    } catch (e) {
      Alert.alert('Could not update', e instanceof Error ? e.message : 'Try again');
    }
  };

  const onDelete = (addr: UserAddress) => {
    if (!token) return;
    Alert.alert('Remove address?', formatAddressOneLine(addr), [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          try {
            const { addresses: next } = await deleteUserAddress(token, addr._id);
            setAddresses(next);
          } catch (e) {
            Alert.alert('Could not remove', e instanceof Error ? e.message : 'Try again');
          }
        },
      },
    ]);
  };

  const submitNewAddress = async () => {
    if (!token) {
      Alert.alert('Session expired', 'Please log in again.');
      await clearSession();
      navigation.getParent()?.getParent()?.reset({
        index: 0,
        routes: [{ name: 'Onboarding' as never }],
      });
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
      setAddOpen(false);
      resetForm();
    } catch (e) {
      Alert.alert('Could not save', e instanceof Error ? e.message : 'Try again');
    } finally {
      setAddSaving(false);
    }
  };

  const bottomPad = Math.max(24, 16 + insets.bottom);

  if (!loading && !token) {
    return (
      <SafeAreaView style={styles.page} edges={['top']}>
        <View style={styles.topBar}>
          <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={12}>
            <Ionicons name="chevron-back" size={24} color="#2C3435" />
          </Pressable>
          <Text style={styles.topTitle}>Saved addresses</Text>
          <View style={{ width: 40 }} />
        </View>
        <View style={styles.guestBox}>
          <Text style={styles.guestTitle}>Log in to save addresses</Text>
          <Text style={styles.guestSub}>Your saved homes and offices will show here for faster booking.</Text>
          <Pressable
            style={styles.primaryBtn}
            onPress={() => navigation.getParent()?.navigate('Login' as never)}
          >
            <Text style={styles.primaryBtnText}>Log in</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.page} edges={['top']}>
      <View style={styles.topBar}>
        <Pressable style={styles.backBtn} onPress={() => navigation.goBack()} hitSlop={12}>
          <Ionicons name="chevron-back" size={24} color="#2C3435" />
        </Pressable>
        <Text style={styles.topTitle}>Saved addresses</Text>
        <Pressable style={styles.addIconBtn} onPress={() => setAddOpen(true)} hitSlop={12}>
          <Ionicons name="add" size={26} color="#0057D2" />
        </Pressable>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 32 }} color="#0057D2" />
      ) : (
        <ScrollView
          contentContainerStyle={[styles.scrollInner, { paddingBottom: bottomPad }]}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
          showsVerticalScrollIndicator={false}
        >
          {err ? <Text style={styles.err}>{err}</Text> : null}
          <Text style={styles.hint}>
            Tap an address to set it as default for new bookings. These addresses also appear on the booking screen.
          </Text>

          {addresses.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="location-outline" size={40} color="#94A3B8" />
              <Text style={styles.emptyTitle}>No saved address yet</Text>
              <Text style={styles.emptySub}>Add your home or office so checkout is faster.</Text>
              <Pressable style={styles.primaryBtn} onPress={() => setAddOpen(true)}>
                <Text style={styles.primaryBtnText}>Add address</Text>
              </Pressable>
            </View>
          ) : (
            addresses.map((addr) => (
              <View key={addr._id} style={[styles.card, addr.isDefault && styles.cardDefault]}>
                <Pressable style={styles.cardMain} onPress={() => void onSetDefault(addr)}>
                  <View style={addr.isDefault ? styles.iconBlue : styles.iconGray}>
                    <Ionicons name="location" size={22} color={addr.isDefault ? '#1E3A8A' : '#586161'} />
                  </View>
                  <View style={styles.cardBody}>
                    <View style={styles.cardTitleRow}>
                      <Text style={styles.cardTitle}>{addr.label || 'Home'}</Text>
                      {addr.isDefault ? (
                        <Text style={styles.defaultTag}>DEFAULT</Text>
                      ) : (
                        <Text style={styles.setDefaultHint}>Tap to set default</Text>
                      )}
                    </View>
                    <Text style={styles.cardAddr}>{formatAddressOneLine(addr)}</Text>
                  </View>
                </Pressable>
                <Pressable style={styles.trashBtn} onPress={() => onDelete(addr)} hitSlop={10}>
                  <Ionicons name="trash-outline" size={20} color="#AC3434" />
                </Pressable>
              </View>
            ))
          )}
        </ScrollView>
      )}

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
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E9EFEF',
    backgroundColor: '#FFFFFF',
  },
  backBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  addIconBtn: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
  topTitle: { fontSize: 17, fontWeight: '700', color: '#2C3435' },
  scrollInner: { paddingHorizontal: 20, paddingTop: 16, gap: 12 },
  err: { color: '#AC3434', fontSize: 14, marginBottom: 8 },
  hint: { color: '#586161', fontSize: 13, lineHeight: 19, marginBottom: 8 },
  emptyCard: {
    marginTop: 24,
    padding: 28,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: '#EEF2F6',
  },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#2C3435', marginTop: 8 },
  emptySub: { fontSize: 14, color: '#64748B', textAlign: 'center', lineHeight: 20 },
  guestBox: { padding: 24, gap: 12 },
  guestTitle: { fontSize: 20, fontWeight: '800', color: '#2C3435' },
  guestSub: { fontSize: 15, color: '#586161', lineHeight: 22 },
  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#EEF2F6',
    overflow: 'hidden',
  },
  cardDefault: { borderColor: '#0057D2', borderWidth: 2 },
  cardMain: { flex: 1, flexDirection: 'row', padding: 16, gap: 14, alignItems: 'flex-start' },
  cardBody: { flex: 1, minWidth: 0 },
  cardTitleRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  cardTitle: { fontSize: 16, fontWeight: '700', color: '#2C3435' },
  defaultTag: {
    fontSize: 10,
    fontWeight: '800',
    color: '#00603E',
    backgroundColor: '#7EFDBE',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 9999,
  },
  setDefaultHint: { fontSize: 11, fontWeight: '600', color: '#006499' },
  cardAddr: { marginTop: 6, fontSize: 14, color: '#586161', lineHeight: 21 },
  iconBlue: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#A9C0FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGray: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#DCE4E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trashBtn: {
    justifyContent: 'center',
    paddingHorizontal: 14,
    borderLeftWidth: 1,
    borderLeftColor: '#F1F5F9',
  },
  primaryBtn: {
    marginTop: 8,
    backgroundColor: '#0057D2',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 9999,
    alignSelf: 'center',
  },
  primaryBtnText: { color: '#FFFFFF', fontWeight: '700', fontSize: 15 },
  modalRoot: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(15,23,42,0.45)' },
  modalKb: { width: '100%', maxHeight: '88%' },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    maxHeight: '100%',
  },
  modalHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  modalTitle: { fontSize: 18, fontWeight: '700', color: '#2C3435' },
  fieldLbl: { marginTop: 10, fontSize: 12, fontWeight: '700', color: '#586161', textTransform: 'uppercase' },
  fieldInp: {
    marginTop: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
    color: '#2C3435',
    backgroundColor: '#FAFBFC',
  },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  checkLbl: { fontSize: 15, fontWeight: '600', color: '#2C3435' },
  saveAddrBtn: {
    marginTop: 20,
    backgroundColor: '#0057D2',
    borderRadius: 9999,
    paddingVertical: 14,
    alignItems: 'center',
  },
  saveAddrBtnTxt: { color: '#FFFFFF', fontWeight: '700', fontSize: 16 },
});
