import { Ionicons } from '@expo/vector-icons';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useRef, useState } from 'react';

import { RootStackParamList } from '../navigation/types';
import { onboardingSlides } from '../constants/data';
import { BottomCTA } from '../components/BottomCTA';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

export function OnboardingScreen({ navigation }: Props) {
  const [index, setIndex] = useState(0);
  const listRef = useRef<FlatList<(typeof onboardingSlides)[number]>>(null);

  return (
    <View style={styles.container}>
      <Text style={styles.brand}>CleanSwift</Text>
      <Text style={styles.tagline}>Pristine spaces, just a tap away.</Text>
      <View style={styles.slideCard}>
        <FlatList
          ref={listRef}
          horizontal
          pagingEnabled
          data={onboardingSlides}
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={(e) => {
            const nextIndex = Math.round(e.nativeEvent.contentOffset.x / 320);
            setIndex(nextIndex);
          }}
          renderItem={({ item }) => (
            <View style={styles.slide}>
              <View style={styles.mainIcon}>
                <Ionicons name={item.icon as keyof typeof Ionicons.glyphMap} size={38} color="#0A5EE7" />
              </View>
              <Text style={styles.title}>{item.title}</Text>
              <Text style={styles.desc}>{item.description}</Text>
              <View style={styles.subCards}>
                <View style={styles.subCard}>
                  <Ionicons name="shield-checkmark" size={20} color="#21C98A" />
                  <Text style={styles.subTitle}>Verified Professionals</Text>
                </View>
                <View style={styles.subCard}>
                  <Ionicons name="cash" size={20} color="#2C7BE5" />
                  <Text style={styles.subTitle}>Affordable Pricing</Text>
                </View>
              </View>
            </View>
          )}
        />
      </View>
      <View style={styles.dots}>
        {onboardingSlides.map((dot, i) => (
          <View key={dot.id} style={[styles.dot, i === index && styles.activeDot]} />
        ))}
      </View>
      <BottomCTA label="Get Started" onPress={() => navigation.navigate('Login')} />
      <Pressable onPress={() => navigation.navigate('Login')}>
        <Text style={styles.login}>Already have an account? Log In</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 18, paddingTop: 58 },
  brand: { color: '#0A5EE7', fontSize: 48, fontWeight: '800', textAlign: 'center' },
  tagline: { color: '#798390', textAlign: 'center', marginTop: 4, marginBottom: 14, fontSize: 14, fontWeight: '600' },
  slideCard: {
    backgroundColor: '#fff',
    borderRadius: 28,
    paddingTop: 18,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.28,
    shadowOffset: { width: 0, height: 18 },
    shadowRadius: 22,
    elevation: 8,
  },
  slide: { width: 320, paddingHorizontal: 18, paddingBottom: 24, alignItems: 'center' },
  mainIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: '#DEE8F8', justifyContent: 'center', alignItems: 'center', marginVertical: 8 },
  title: { fontSize: 42 / 1.5, fontWeight: '800', color: '#212933', marginTop: 4 },
  desc: { textAlign: 'center', color: '#5D6877', fontSize: 16 / 1.1, lineHeight: 28, marginTop: 10 },
  subCards: { flexDirection: 'row', marginTop: 18, gap: 10 },
  subCard: { flex: 1, minHeight: 140, borderRadius: 0, backgroundColor: '#fff', padding: 10, gap: 10 },
  subTitle: { color: '#29313D', fontSize: 16 / 1.2, fontWeight: '700', lineHeight: 23 },
  dots: { flexDirection: 'row', alignSelf: 'center', gap: 6, marginVertical: 14 },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#7D8795' },
  activeDot: { width: 24, backgroundColor: '#0A5EE7' },
  login: { textAlign: 'center', color: '#0A5EE7', marginTop: 14, fontSize: 20 / 1.2, fontWeight: '700' },
});
