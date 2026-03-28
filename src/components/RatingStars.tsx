import { Ionicons } from '@expo/vector-icons';
import { View, Text, StyleSheet } from 'react-native';

import { Colors } from '../constants/theme';

type Props = { rating: number; reviews?: string };

export function RatingStars({ rating, reviews }: Props) {
  return (
    <View style={styles.row}>
      <Ionicons name="star" size={14} color="#F6C344" />
      <Text style={styles.rating}>{rating.toFixed(1)}</Text>
      {reviews ? <Text style={styles.reviews}>{reviews}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  rating: { color: Colors.text, fontSize: 13, fontWeight: '700' },
  reviews: { color: Colors.muted, fontSize: 12 },
});
