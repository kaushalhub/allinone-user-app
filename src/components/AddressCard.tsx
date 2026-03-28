import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '../constants/theme';

type Props = {
  title: string;
  address: string;
  selected?: boolean;
  tag?: string;
};

export function AddressCard({ title, address, selected, tag }: Props) {
  return (
    <Pressable style={[styles.card, selected && styles.selected]}>
      <View style={styles.icon}>
        <Ionicons name="home-outline" size={18} color="#6F89A8" />
      </View>
      <View style={{ flex: 1 }}>
        <View style={styles.row}>
          <Text style={styles.title}>{title}</Text>
          {tag ? <Text style={styles.tag}>{tag}</Text> : null}
        </View>
        <Text style={styles.address}>{address}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radius.md,
    backgroundColor: '#F3F6FA',
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderColor: '#E0E6EE',
  },
  selected: { borderColor: Colors.primary, backgroundColor: '#F7FBFF' },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#E2ECF7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontSize: 16, fontWeight: '700', color: '#1A2431' },
  tag: { color: '#119E66', fontSize: 11, fontWeight: '700' },
  address: { marginTop: 4, color: '#5E6C7D', fontSize: 13, lineHeight: 18 },
});
