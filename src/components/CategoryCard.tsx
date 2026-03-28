import { Ionicons } from '@expo/vector-icons';
import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Colors, Radius } from '../constants/theme';

type Props = {
  title: string;
  icon?: keyof typeof Ionicons.glyphMap;
  iconBg?: string;
  iconColor?: string;
  customIcon?: ReactNode;
  onPress?: () => void;
};

export function CategoryCard({
  title,
  icon = 'home-outline',
  iconBg,
  iconColor,
  customIcon,
  onPress,
}: Props) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      {customIcon ? (
        customIcon
      ) : (
        <View style={[styles.iconWrap, iconBg ? { backgroundColor: iconBg } : null]}>
          <Ionicons name={icon} size={20} color={iconColor || Colors.primary} />
        </View>
      )}
      <Text style={styles.title}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: '#F0F4F4',
    borderRadius: 32,
    padding: 20,
    minHeight: 156,
    gap: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 2,
    elevation: 1,
  },
  title: { color: '#2C3435', fontSize: 14, fontWeight: '700', lineHeight: 20, textAlign: 'center' },
});
