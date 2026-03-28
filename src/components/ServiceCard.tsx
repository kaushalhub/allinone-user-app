import { Image, Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors } from '../constants/theme';
import { RatingStars } from './RatingStars';

type Props = {
  title: string;
  rating: number;
  price: number;
  imageUri?: string | null;
  subtitle?: string;
  onPress?: () => void;
};

export function ServiceCard({ title, rating, price, imageUri, subtitle, onPress }: Props) {
  const inner = (
    <>
      <View style={styles.topBadge}><Text style={styles.topBadgeText}>VERIFIED PRO</Text></View>
      {imageUri ? (
        <Image source={{ uri: imageUri }} style={styles.image} />
      ) : (
        <Image source={require('../../assets/icon.png')} style={styles.image} />
      )}
      <View style={styles.content}>
        <View style={styles.row}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.price}>₹{price.toLocaleString('en-IN')}</Text>
        </View>
        <RatingStars rating={rating} reviews="4.8k reviews" />
        <Text style={styles.sub} numberOfLines={2}>
          {subtitle || 'Professional-grade finish for your space.'}
        </Text>
      </View>
    </>
  );

  if (onPress) {
    return (
      <Pressable style={styles.card} onPress={onPress}>
        {inner}
      </Pressable>
    );
  }

  return <View style={styles.card}>{inner}</View>;
}

const styles = StyleSheet.create({
  card: {
    width: 280,
    borderRadius: 32,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E9EFEF',
    padding: 0,
    marginRight: 16,
    overflow: 'hidden',
  },
  topBadge: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 2,
    backgroundColor: '#1A2F2B',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 3,
  },
  topBadgeText: { color: '#78F0C4', fontSize: 8, fontWeight: '700' },
  image: { width: '100%', height: 160, marginBottom: 0 },
  content: { padding: 16, gap: 8 },
  title: { color: '#2C3435', fontSize: 16, fontWeight: '700', marginBottom: 0, flex: 1 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { color: '#0057D2', fontSize: 16, fontWeight: '700' },
  sub: { color: '#586161', fontSize: 12, marginTop: 4 },
});
