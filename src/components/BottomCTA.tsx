import { Pressable, StyleSheet, Text, ViewStyle } from 'react-native';

import { Colors, Radius } from '../constants/theme';

type Props = { label: string; onPress?: () => void; style?: ViewStyle };

export function BottomCTA({ label, onPress, style }: Props) {
  return (
    <Pressable style={[styles.button, style]} onPress={onPress}>
      <Text style={styles.text}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: 16,
    alignItems: 'center',
    shadowColor: '#00358A',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.4,
    shadowRadius: 18,
    elevation: 10,
  },
  text: { color: Colors.white, fontSize: 22, fontWeight: '700' },
});
