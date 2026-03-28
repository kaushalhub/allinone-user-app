import { Ionicons } from '@expo/vector-icons';

const ICON_MAP: Record<string, keyof typeof Ionicons.glyphMap> = {
  home: 'home-outline',
  sofa: 'bed-outline',
  droplet: 'water-outline',
  flame: 'flame-outline',
  sparkles: 'sparkles-outline',
  grid: 'grid-outline',
};

export function resolveServiceIonicon(icon?: string): keyof typeof Ionicons.glyphMap {
  if (icon && ICON_MAP[icon]) return ICON_MAP[icon];
  return 'ellipse-outline';
}
