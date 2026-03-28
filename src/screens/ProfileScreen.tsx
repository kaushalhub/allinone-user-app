import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { updateUserProfile, type UserProfile as UserProfileRecord, uploadUserProfilePhoto } from '../api/user';
import { resolveMediaUrl } from '../config/api';
import { ProfileStackParamList } from '../navigation/types';
import { clearSession, getSession } from '../store/session';
import { getProfileWithSessionToken } from '../services/authApi';
import { useCurrentLocation } from '../hooks/useCurrentLocation';
import { formatRupeeInr } from '../utils/price';

type ProfileNavigationProp = NativeStackNavigationProp<ProfileStackParamList, 'ProfileHome'>;

const GENDER_OPTIONS: { value: string; label: string }[] = [
  { value: '', label: 'Prefer not to say' },
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
];

function formatDobForInput(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function sameDob(a: string | null | undefined, bInput: string): boolean {
  return formatDobForInput(a) === bInput.trim();
}

export function ProfileScreen() {
  const navigation = useNavigation<ProfileNavigationProp>();
  const insets = useSafeAreaInsets();
  const { locationLabel } = useCurrentLocation();

  const [user, setUser] = useState<UserProfileRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [dobInput, setDobInput] = useState('');
  const [genderValue, setGenderValue] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const load = useCallback(async () => {
    setErr(null);
    setLoading(true);
    try {
      const session = await getSession();
      if (!session?.token) {
        setUser(null);
        setLoading(false);
        return;
      }
      const { user: u } = await getProfileWithSessionToken(session.token);
      setUser(u as UserProfileRecord);
      setNameInput(u.name || '');
      setEmailInput((u as UserProfileRecord).email || '');
      setDobInput(formatDobForInput((u as UserProfileRecord).dateOfBirth));
      setGenderValue((u as UserProfileRecord).gender || '');
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not load profile');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load])
  );

  const openEdit = () => {
    if (!user) return;
    setErr(null);
    setNameInput(user.name || '');
    setEmailInput(user.email || '');
    setDobInput(formatDobForInput(user.dateOfBirth));
    setGenderValue(user.gender || '');
    setEditing(true);
  };

  const handleLogout = async () => {
    await clearSession();
    navigation.getParent()?.reset({
      index: 0,
      routes: [{ name: 'Onboarding' as never }],
    });
  };

  const walletDisplay = user?.wallet != null ? formatRupeeInr(user.wallet) : '—';
  const phoneDisplay = user?.phone ? `+91 ${user.phone.replace(/^(\+91)?/, '')}` : 'Not set';
  const avatarResolved = user?.profilePhotoUrl ? resolveMediaUrl(user.profilePhotoUrl) : null;

  const pickProfilePhoto = async () => {
    if (!user || savingProfile || uploadingPhoto) return;
    setErr(null);
    try {
      const session = await getSession();
      if (!session?.token) {
        await clearSession();
        navigation.getParent()?.reset({
          index: 0,
          routes: [{ name: 'Onboarding' as never }],
        });
        return;
      }
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setErr('Allow photo access in Settings to change your picture.');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
      });
      if (res.canceled || !res.assets?.[0]) return;
      const asset = res.assets[0];
      const uri = asset.uri;
      const mime = asset.mimeType || 'image/jpeg';
      const name =
        asset.fileName ||
        (uri.includes('.') ? uri.split('/').pop() : null) ||
        `profile-${Date.now()}.jpg`;
      setUploadingPhoto(true);
      const { user: updated } = await uploadUserProfilePhoto(session.token, { uri, name, type: mime });
      setUser(updated);
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Could not update photo');
    } finally {
      setUploadingPhoto(false);
    }
  };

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
            {avatarResolved ? (
              <Image source={{ uri: avatarResolved }} style={styles.avatar} />
            ) : (
              <Image source={require('../../assets/icon.png')} style={styles.avatar} />
            )}
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: scrollBottomPad }]}
        showsVerticalScrollIndicator={false}
      >
        {loading ? <ActivityIndicator style={{ marginVertical: 16 }} color="#0057D2" /> : null}
        {err && !editing ? <Text style={styles.err}>{err}</Text> : null}

        {!loading && !user ? (
          <View style={{ gap: 8 }}>
            <Text style={styles.name}>Guest</Text>
            <Text style={styles.phone}>Log in to manage your profile.</Text>
            <Pressable
              style={styles.loginBtn}
              onPress={() => navigation.getParent()?.navigate('Login' as never)}
            >
              <Text style={styles.loginText}>Log in</Text>
            </Pressable>
          </View>
        ) : null}

        {user ? (
          <>
            <View style={styles.profileHeader}>
              <View style={styles.avatarLargeWrap}>
                {avatarResolved ? (
                  <Image source={{ uri: avatarResolved }} style={styles.avatarLarge} />
                ) : (
                  <Image source={require('../../assets/icon.png')} style={styles.avatarLarge} />
                )}
                {(uploadingPhoto || savingProfile) && (
                  <View style={styles.avatarLoading}>
                    <ActivityIndicator color="#FFFFFF" />
                  </View>
                )}
                <Pressable style={styles.editBtn} onPress={openEdit} disabled={uploadingPhoto}>
                  <Ionicons name="create-outline" size={10} color="#FFFFFF" />
                </Pressable>
              </View>
              <Text style={styles.name}>{user.name || 'CleanSwift User'}</Text>
            </View>

            <View style={styles.statsRow}>
              <View style={styles.statCard}>
                <Ionicons name="shield-checkmark-outline" size={20} color="#0057D2" />
                <Text style={styles.statLabel}>WALLET</Text>
                <Text style={styles.statValue}>{walletDisplay}</Text>
              </View>
              <View style={styles.statCard}>
                <Ionicons name="gift-outline" size={18} color="#006D47" />
                <Text style={styles.statLabel}>REFERRAL CODE</Text>
                <Text style={styles.statValue}>{user.referralCode || 'Not assigned'}</Text>
              </View>
            </View>

            <View style={styles.options}>
              <OptionRow
                icon="map-outline"
                iconColor="#0057D2"
                bg="rgba(0,87,210,0.05)"
                label="Saved Addresses"
                onPress={() => navigation.navigate('SavedAddresses')}
              />
              <OptionRow
                icon="wallet-outline"
                iconColor="#006D47"
                bg="rgba(0,109,71,0.05)"
                label="Wallet Balance"
                sub={walletDisplay}
              />
              <OptionRow
                icon="gift-outline"
                iconColor="#006499"
                bg="rgba(0,100,153,0.05)"
                label="Referral & Earn"
                sub={user.referralCode ? `Your code: ${user.referralCode}` : undefined}
                onPress={() => navigation.navigate('Referral')}
              />
              <OptionRow
                icon="headset-outline"
                iconColor="#586161"
                bg="rgba(88,97,97,0.05)"
                label="Help & Support"
                onPress={() => navigation.navigate('HelpSupport')}
              />
              <OptionRow
                icon="information-circle-outline"
                iconColor="#586161"
                bg="rgba(88,97,97,0.05)"
                label="About CleanSwift"
              />

              <Pressable style={styles.logoutBtn} onPress={handleLogout}>
                <Ionicons name="log-out-outline" size={18} color="#AC3434" />
                <Text style={styles.logoutText}>Logout</Text>
              </Pressable>
            </View>
          </>
        ) : null}

        <Text style={styles.version}>VERSION 2.4.0 (PRISTINE CANVAS)</Text>
      </ScrollView>

      {user && editing ? (
        <View style={styles.editSheetRoot} pointerEvents="box-none">
          <Pressable
            style={styles.editBackdrop}
            onPress={() => !savingProfile && !uploadingPhoto && setEditing(false)}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={styles.editKeyboardWrap}
          >
            <View style={[styles.editCard, { paddingBottom: Math.max(20, 12 + insets.bottom) }]}>
              <Text style={styles.editTitle}>Edit profile</Text>
              {err ? <Text style={styles.editErr}>{err}</Text> : null}
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.editScrollInner}
              >
                <View style={styles.editPhotoRow}>
                  <View style={styles.editPhotoWrap}>
                    {avatarResolved ? (
                      <Image source={{ uri: avatarResolved }} style={styles.editPhotoImg} />
                    ) : (
                      <Image source={require('../../assets/icon.png')} style={styles.editPhotoImg} />
                    )}
                    {uploadingPhoto ? (
                      <View style={styles.editPhotoLoading}>
                        <ActivityIndicator color="#FFFFFF" />
                      </View>
                    ) : null}
                  </View>
                  <Pressable
                    style={[styles.changePhotoBtn, uploadingPhoto && { opacity: 0.6 }]}
                    disabled={uploadingPhoto}
                    onPress={() => void pickProfilePhoto()}
                  >
                    <Text style={styles.changePhotoBtnText}>Change photo</Text>
                  </Pressable>
                </View>

                <Text style={styles.editLabel}>Full name</Text>
                <TextInput
                  style={styles.editTextField}
                  value={nameInput}
                  onChangeText={setNameInput}
                  placeholder="Your name"
                  placeholderTextColor="#94A1A3"
                  autoCapitalize="words"
                />

                <Text style={styles.editLabel}>Mobile</Text>
                <Text style={styles.editReadOnlyField}>{phoneDisplay}</Text>
                <Text style={styles.editHint}>Verified with OTP — contact support to change.</Text>

                <Text style={styles.editLabel}>Email</Text>
                <TextInput
                  style={styles.editTextField}
                  value={emailInput}
                  onChangeText={setEmailInput}
                  placeholder="you@example.com"
                  placeholderTextColor="#94A1A3"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                />

                <Text style={styles.editLabel}>Date of birth</Text>
                <TextInput
                  style={styles.editTextField}
                  value={dobInput}
                  onChangeText={setDobInput}
                  placeholder="YYYY-MM-DD"
                  placeholderTextColor="#94A1A3"
                  keyboardType="numbers-and-punctuation"
                />

                <Text style={styles.editLabel}>Gender</Text>
                <View style={styles.genderRow}>
                  {GENDER_OPTIONS.map((opt) => {
                    const selected = genderValue === opt.value;
                    return (
                      <Pressable
                        key={opt.value || 'unspecified'}
                        style={[styles.genderChip, selected && styles.genderChipSelected]}
                        onPress={() => setGenderValue(opt.value)}
                      >
                        <Text style={[styles.genderChipText, selected && styles.genderChipTextSelected]}>
                          {opt.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </ScrollView>

              <View style={styles.editActionsRow}>
                <Pressable
                  style={[styles.editBtnGhost, (savingProfile || uploadingPhoto) && { opacity: 0.7 }]}
                  disabled={savingProfile || uploadingPhoto}
                  onPress={() => setEditing(false)}
                >
                  <Text style={styles.editBtnGhostText}>Cancel</Text>
                </Pressable>
                <Pressable
                  style={[styles.editBtnPrimary, (savingProfile || uploadingPhoto) && { opacity: 0.7 }]}
                  disabled={savingProfile || uploadingPhoto}
                  onPress={async () => {
                    if (!user) return;
                    const trimmedName = nameInput.trim();
                    if (!trimmedName) {
                      setErr('Please enter your name');
                      return;
                    }
                    setErr(null);
                    const body: Parameters<typeof updateUserProfile>[1] = {};
                    if (trimmedName !== (user.name || '').trim()) body.name = trimmedName;
                    if (emailInput.trim().toLowerCase() !== (user.email || '').trim().toLowerCase()) {
                      body.email = emailInput.trim().toLowerCase();
                    }
                    if (!sameDob(user.dateOfBirth, dobInput)) {
                      body.dateOfBirth = dobInput.trim() === '' ? null : dobInput.trim();
                    }
                    const ug = user.gender || '';
                    if (genderValue !== ug) body.gender = genderValue;

                    if (Object.keys(body).length === 0) {
                      setEditing(false);
                      return;
                    }

                    try {
                      setSavingProfile(true);
                      const session = await getSession();
                      if (!session?.token) {
                        await clearSession();
                        navigation.getParent()?.reset({
                          index: 0,
                          routes: [{ name: 'Onboarding' as never }],
                        });
                        return;
                      }
                      const { user: updated } = await updateUserProfile(session.token, body);
                      setUser(updated);
                      setEditing(false);
                    } catch (e) {
                      setErr(e instanceof Error ? e.message : 'Could not save profile');
                    } finally {
                      setSavingProfile(false);
                    }
                  }}
                >
                  {savingProfile ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text style={styles.editBtnPrimaryText}>Save</Text>
                  )}
                </Pressable>
              </View>
            </View>
          </KeyboardAvoidingView>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

function OptionRow({
  icon,
  iconColor,
  bg,
  label,
  sub,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  bg: string;
  label: string;
  sub?: string;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.optionRow} onPress={onPress}>
      <View style={styles.optionLeft}>
        <View style={[styles.optionIconWrap, { backgroundColor: bg }]}>
          <Ionicons name={icon} size={20} color={iconColor} />
        </View>
        <View>
          <Text style={styles.optionLabel}>{label}</Text>
          {sub ? <Text style={styles.optionSub}>{sub}</Text> : null}
        </View>
      </View>
      <Ionicons name="chevron-forward" size={12} color="#ABB3B4" />
    </Pressable>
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
  locationWrap: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  locationLabel: { color: '#747C7D', fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationValue: { color: '#2C3435', fontSize: 14, fontWeight: '700' },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  iconBtn: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center' },
  avatarRing: { width: 40, height: 40, borderRadius: 20, borderWidth: 2, borderColor: '#A9C0FF', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
  avatar: { width: 36, height: 36, borderRadius: 18 },
  err: { color: '#AC3434', fontSize: 14, marginTop: 4 },
  content: { paddingHorizontal: 24, paddingVertical: 32, gap: 32 },
  profileHeader: { alignItems: 'center' },
  avatarLargeWrap: { width: 112, height: 112, borderRadius: 56, backgroundColor: '#FFFFFF', overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.1, shadowRadius: 15, elevation: 4 },
  avatarLarge: { width: 112, height: 112, borderRadius: 56 },
  avatarLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtn: {
    position: 'absolute',
    right: -8,
    bottom: -8,
    width: 30.5,
    height: 30.5,
    borderRadius: 15.25,
    borderWidth: 2,
    borderColor: '#FFFFFF',
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { marginTop: 16, color: '#2C3435', fontSize: 24, fontWeight: '800', letterSpacing: -0.6 },
  phone: { marginTop: 4, color: '#586161', fontSize: 16, fontWeight: '500' },
  contactBlock: { marginTop: 20, alignSelf: 'stretch', width: '100%', maxWidth: 320, gap: 4 },
  contactLabel: {
    marginTop: 10,
    color: '#747C7D',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  contactValue: { color: '#2C3435', fontSize: 15, fontWeight: '600' },
  statsRow: { flexDirection: 'row', gap: 16 },
  statCard: { flex: 1, minHeight: 112, borderRadius: 32, borderWidth: 1, borderColor: 'rgba(171,179,180,0.1)', backgroundColor: '#F0F4F4', padding: 20, justifyContent: 'space-between' },
  statLabel: { color: '#586161', fontSize: 11, fontWeight: '700', letterSpacing: 1.1, textTransform: 'uppercase' },
  statValue: { color: '#2C3435', fontSize: 18, fontWeight: '700' },
  options: { gap: 8 },
  optionRow: {
    height: 72,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  optionLeft: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  optionIconWrap: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  optionLabel: { color: '#2C3435', fontSize: 16, fontWeight: '600' },
  optionSub: { color: '#006D47', fontSize: 12, fontWeight: '700' },
  logoutBtn: {
    marginTop: 16,
    height: 56,
    borderRadius: 32,
    backgroundColor: 'rgba(172,52,52,0.05)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  logoutText: { color: '#AC3434', fontSize: 16, fontWeight: '700' },
  loginBtn: {
    marginTop: 8,
    alignSelf: 'flex-start',
    backgroundColor: '#0057D2',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 9999,
  },
  loginText: { color: '#FFFFFF', fontWeight: '700', fontSize: 14 },
  editSheetRoot: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    justifyContent: 'flex-end',
    alignItems: 'center',
    zIndex: 40,
  },
  editBackdrop: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(15,23,42,0.45)',
  },
  editKeyboardWrap: { width: '100%', maxHeight: '92%' },
  editCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 24,
    paddingTop: 18,
    maxHeight: '100%',
  },
  editScrollInner: { paddingBottom: 8, gap: 4 },
  editTitle: { fontSize: 18, fontWeight: '700', color: '#2C3435', marginBottom: 4 },
  editErr: { color: '#AC3434', fontSize: 13, marginBottom: 4 },
  editLabel: { fontSize: 12, fontWeight: '700', color: '#586161', textTransform: 'uppercase', letterSpacing: 0.8, marginTop: 12 },
  editTextField: {
    marginTop: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#2C3435',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FAFBFC',
  },
  editReadOnlyField: {
    marginTop: 6,
    paddingVertical: 12,
    paddingHorizontal: 14,
    fontSize: 16,
    fontWeight: '600',
    color: '#475569',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EEF2F6',
    backgroundColor: '#F1F5F9',
  },
  editHint: { marginTop: 4, fontSize: 11, color: '#94A3B8' },
  editPhotoRow: { flexDirection: 'row', alignItems: 'center', gap: 16, marginBottom: 8 },
  editPhotoWrap: { width: 72, height: 72, borderRadius: 36, overflow: 'hidden', backgroundColor: '#EEF2F6' },
  editPhotoImg: { width: 72, height: 72, borderRadius: 36 },
  editPhotoLoading: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(15,23,42,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  changePhotoBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#0057D2',
    backgroundColor: 'rgba(0,87,210,0.06)',
  },
  changePhotoBtnText: { color: '#0057D2', fontWeight: '700', fontSize: 14 },
  genderRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 10 },
  genderChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    backgroundColor: '#FAFBFC',
  },
  genderChipSelected: { borderColor: '#0057D2', backgroundColor: 'rgba(0,87,210,0.08)' },
  genderChipText: { fontSize: 13, fontWeight: '600', color: '#64748B' },
  genderChipTextSelected: { color: '#0057D2' },
  editActionsRow: { marginTop: 16, flexDirection: 'row', justifyContent: 'flex-end', gap: 12 },
  editBtnGhost: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 9999,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  editBtnGhostText: { fontSize: 14, fontWeight: '600', color: '#475569' },
  editBtnPrimary: {
    paddingHorizontal: 22,
    paddingVertical: 10,
    borderRadius: 9999,
    backgroundColor: '#0057D2',
    minWidth: 100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtnPrimaryText: { fontSize: 14, fontWeight: '700', color: '#FFFFFF' },
  version: {
    textAlign: 'center',
    color: '#ABB3B4',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
