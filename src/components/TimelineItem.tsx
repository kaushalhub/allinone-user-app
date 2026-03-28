import { StyleSheet, Text, View } from 'react-native';

import { Colors } from '../constants/theme';

type Props = { title: string; subtitle: string; active?: boolean; completed?: boolean };

export function TimelineItem({ title, subtitle, active, completed }: Props) {
  return (
    <View style={styles.row}>
      <View style={[styles.dot, completed && styles.dotDone, active && styles.dotActive]} />
      <View style={styles.textWrap}>
        <Text style={[styles.title, active && styles.activeTitle]}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 10 },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginTop: 4,
    backgroundColor: '#D4DCE6',
    borderWidth: 3,
    borderColor: '#ECF2F7',
  },
  dotDone: { backgroundColor: '#1CBA72' },
  dotActive: { backgroundColor: '#0A5EE7' },
  textWrap: { flex: 1 },
  title: { fontSize: 17, fontWeight: '700', color: '#1B2431' },
  activeTitle: { color: '#0A5EE7' },
  subtitle: { marginTop: 2, fontSize: 13, color: '#667588' },
});
