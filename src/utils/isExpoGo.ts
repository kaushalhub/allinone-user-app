import Constants from 'expo-constants';

/** Expo Go (SDK 53+) has no remote push APIs — use a dev build for tokens & tap handlers. */
export function isExpoGo(): boolean {
  return Constants.appOwnership === 'expo';
}
