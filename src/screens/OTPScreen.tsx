import { useEffect, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/types';
import { resendOtp, verifyOtp } from '../services/authApi';
import { saveSession } from '../store/session';
import { clearOtpSession, getOtpSession, setOtpSession } from '../store/otpSession';
import { consumePendingReferralCode } from '../store/pendingReferral';

type Props = NativeStackScreenProps<RootStackParamList, 'OTP'>;

const RESEND_SECONDS = 30;

function onlyDigits(value: string) {
  return value.replace(/\D/g, '').slice(0, 6);
}

export function OTPScreen({ navigation, route }: Props) {
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);

  const { phoneNumber } = route.params;
  const canVerify = code.length === 6 && !isVerifying;
  const canResend = secondsLeft === 0 && !isResending;

  useEffect(() => {
    if (secondsLeft === 0) return;
    const timerId = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timerId);
  }, [secondsLeft]);

  const handleVerify = async () => {
    const { requestId } = getOtpSession();
    if (!requestId) {
      setError('Session expired. Please request OTP again.');
      return;
    }
    if (code.length !== 6) {
      setError('Please enter valid 6-digit OTP.');
      return;
    }

    try {
      setError('');
      setIsVerifying(true);
      const pendingRef = await consumePendingReferralCode();
      const loginResponse = await verifyOtp(phoneNumber, code, requestId, pendingRef || undefined);
      if (!loginResponse.sessionToken) {
        throw new Error('Server did not return a session token.');
      }
      await saveSession({
        token: loginResponse.sessionToken,
        userId: loginResponse.user?._id,
        phone: loginResponse.user?.phone,
      });
      clearOtpSession();
      navigation.reset({ index: 0, routes: [{ name: 'MainTabs' }] });
    } catch (verifyError) {
      const message = verifyError instanceof Error ? verifyError.message : 'Invalid OTP. Please try again.';
      setError(message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    try {
      setError('');
      setIsResending(true);
      const { requestId } = getOtpSession();
      const response = await resendOtp(phoneNumber, requestId);
      setOtpSession(response.requestId || response.otpSessionId, phoneNumber);
      setSecondsLeft(RESEND_SECONDS);
      setCode('');
    } catch (resendError) {
      const message = resendError instanceof Error ? resendError.message : 'Unable to resend OTP right now.';
      setError(message);
    } finally {
      setIsResending(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <View style={styles.content}>
        <Text style={styles.title}>Enter OTP</Text>
        <Text style={styles.subtitle}>We sent a 6-digit code to {phoneNumber}</Text>

        <TextInput
          value={code}
          onChangeText={(value) => setCode(onlyDigits(value))}
          keyboardType="number-pad"
          maxLength={6}
          style={styles.otpInput}
          placeholder="------"
          placeholderTextColor="#B3BDBE"
          textAlign="center"
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={[styles.verifyBtn, !canVerify && styles.disabled]} onPress={handleVerify} disabled={!canVerify}>
          {isVerifying ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.verifyText}>Verify OTP</Text>}
        </Pressable>

        <Pressable style={styles.resendBtn} onPress={handleResend} disabled={!canResend}>
          <Text style={[styles.resendText, !canResend && styles.resendDisabled]}>
            {canResend ? 'Resend OTP' : `Resend OTP in ${secondsLeft}s`}
          </Text>
          {isResending ? <ActivityIndicator size="small" color="#0057D2" style={styles.resendLoader} /> : null}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  content: { flex: 1, paddingHorizontal: 24, justifyContent: 'center' },
  title: { color: '#2C3435', fontSize: 28, fontWeight: '800', textAlign: 'center' },
  subtitle: { marginTop: 10, color: '#586161', fontSize: 14, lineHeight: 22, textAlign: 'center', marginBottom: 28 },
  otpInput: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D7DFE0',
    backgroundColor: '#FFFFFF',
    fontSize: 24,
    letterSpacing: 12,
    color: '#2C3435',
    fontWeight: '700',
    paddingHorizontal: 16,
  },
  error: { marginTop: 10, color: '#CC2A2A', fontSize: 13, lineHeight: 18, textAlign: 'center' },
  verifyBtn: {
    marginTop: 24,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.55 },
  resendBtn: { marginTop: 16, minHeight: 24, alignItems: 'center', justifyContent: 'center' },
  resendText: { color: '#0057D2', fontSize: 14, fontWeight: '700' },
  resendDisabled: { color: '#8FA0B3' },
  resendLoader: { marginTop: 8 },
});
