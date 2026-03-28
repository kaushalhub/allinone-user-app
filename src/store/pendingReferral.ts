import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'cleanswift_pending_referral_code';

export async function setPendingReferralCode(code: string | null | undefined): Promise<void> {
  const c = String(code || '').trim().toUpperCase();
  if (!c) {
    await AsyncStorage.removeItem(KEY);
    return;
  }
  await AsyncStorage.setItem(KEY, c);
}

export async function peekPendingReferralCode(): Promise<string | null> {
  const v = await AsyncStorage.getItem(KEY);
  return v ? v.trim().toUpperCase() : null;
}

export async function consumePendingReferralCode(): Promise<string | null> {
  const v = await peekPendingReferralCode();
  if (v) await AsyncStorage.removeItem(KEY);
  return v;
}
