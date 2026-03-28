import { useEffect } from 'react';
import { ImageBackground, StyleSheet, Text, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';

import { RootStackParamList } from '../navigation/types';
import { getProfileWithSessionToken } from '../services/authApi';
import { clearSession, getSession } from '../store/session';

type Props = NativeStackScreenProps<RootStackParamList, 'Splash'>;

export function SplashScreen({ navigation }: Props) {
  useEffect(() => {
    const bootstrap = async () => {
      // Keep splash visible briefly, then route based on persisted backend session.
      await new Promise((resolve) => setTimeout(resolve, 1200));
      const session = await getSession();

      if (!session?.token) {
        navigation.replace('Onboarding');
        return;
      }

      try {
        await getProfileWithSessionToken(session.token);
        navigation.replace('MainTabs');
      } catch {
        await clearSession();
        navigation.replace('Onboarding');
      }
    };

    bootstrap();
  }, [navigation]);

  return (
    <ImageBackground
      source={require('../../assets/icon.png')}
      style={styles.bg}
      resizeMode="cover"
    >
      <View style={styles.overlay} />
      <View style={styles.center}>
        <Text style={styles.brand}>CleanSwift</Text>
        <Text style={styles.tagline}>Pristine spaces, just a tap away.</Text>
      </View>
      <View style={styles.progressWrap}>
        <View style={styles.progressFill} />
      </View>
      <View style={styles.badges}>
        <View style={styles.badge}><Text style={styles.badgeText}>Verified Pros</Text></View>
        <View style={styles.badge}><Text style={styles.badgeText}>Fully Insured</Text></View>
      </View>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  bg: { flex: 1, justifyContent: 'flex-end', padding: 24 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(2,8,14,0.56)' },
  center: { position: 'absolute', top: '40%', left: 0, right: 0, alignItems: 'center' },
  brand: { color: '#0A5EE7', fontSize: 52, fontWeight: '800' },
  tagline: { color: '#CED7E3', fontSize: 14, marginTop: 10, fontWeight: '600' },
  progressWrap: { height: 8, borderRadius: 8, backgroundColor: '#1D2C3C', overflow: 'hidden', marginBottom: 18 },
  progressFill: { width: '68%', height: '100%', borderRadius: 8, backgroundColor: '#5AF2C6' },
  badges: { flexDirection: 'row', gap: 10, marginBottom: 30 },
  badge: { backgroundColor: 'rgba(20,38,48,0.84)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 24 },
  badgeText: { color: '#88EED3', fontSize: 12, fontWeight: '700' },
});
