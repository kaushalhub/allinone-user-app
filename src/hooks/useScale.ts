import { useWindowDimensions } from 'react-native';

export function useScale(baseWidth = 390) {
  const { width } = useWindowDimensions();
  const ratio = width / baseWidth;
  return (size: number) => Math.round(size * ratio);
}
