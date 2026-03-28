import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/types';
import { sendOtp } from '../services/authApi';
import { setOtpSession } from '../store/otpSession';

type Props = NativeStackScreenProps<RootStackParamList, 'Login'>;

function normalizeIndianPhone(input: string) {
  const digits = input.replace(/\D/g, '');
  return digits.slice(-10);
}

export function LoginScreen({ navigation }: Props) {
  const [phone, setPhone] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const phoneDigits = normalizeIndianPhone(phone);
  const canSubmit = phoneDigits.length === 10 && !isLoading;

  const handleSendOtp = async () => {
    if (phoneDigits.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    try {
      setError('');
      setIsLoading(true);
      const fullPhoneNumber = `+91${phoneDigits}`;
      const response = await sendOtp(fullPhoneNumber);
      setOtpSession(response.requestId || response.otpSessionId, fullPhoneNumber);
      navigation.navigate('OTP', { phoneNumber: fullPhoneNumber });
    } catch (sendError) {
      const message = sendError instanceof Error ? sendError.message : 'Failed to send OTP. Please try again.';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.page}>
      <View style={styles.content}>
        <Text style={styles.brand}>CleanSwift</Text>
        <Text style={styles.title}>Login with Phone</Text>
        <Text style={styles.subtitle}>Enter your mobile number to receive OTP</Text>

        <View style={styles.inputWrap}>
          <Text style={styles.prefix}>+91</Text>
          <TextInput
            value={phone}
            onChangeText={setPhone}
            placeholder="Enter phone number"
            keyboardType="number-pad"
            maxLength={14}
            style={styles.input}
            placeholderTextColor="#9AA5A6"
          />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable style={[styles.button, !canSubmit && styles.buttonDisabled]} onPress={handleSendOtp} disabled={!canSubmit}>
          {isLoading ? <ActivityIndicator color="#FFFFFF" /> : <Text style={styles.buttonText}>Send OTP</Text>}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#F7FAFA' },
  content: { flex: 1, paddingHorizontal: 24, justifyContent: 'center' },
  brand: { color: '#0057D2', fontSize: 32, fontWeight: '800', textAlign: 'center', marginBottom: 16 },
  title: { color: '#2C3435', fontSize: 26, fontWeight: '800', textAlign: 'center' },
  subtitle: { color: '#586161', fontSize: 14, lineHeight: 22, textAlign: 'center', marginTop: 8, marginBottom: 28 },
  inputWrap: {
    height: 56,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#D7DFE0',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  prefix: { color: '#2C3435', fontSize: 18, fontWeight: '700' },
  input: { flex: 1, color: '#2C3435', fontSize: 18, fontWeight: '600' },
  error: { marginTop: 10, color: '#CC2A2A', fontSize: 13, lineHeight: 18 },
  button: {
    marginTop: 24,
    height: 52,
    borderRadius: 16,
    backgroundColor: '#0057D2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonDisabled: { opacity: 0.55 },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '700' },
});
