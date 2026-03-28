import { Text, StyleSheet } from 'react-native';

import { Colors } from '../constants/theme';

export function PriceTag({ price }: { price: number }) {
  return <Text style={styles.price}>₹{price}</Text>;
}

const styles = StyleSheet.create({
  price: { fontSize: 20, fontWeight: '800', color: Colors.text },
});
