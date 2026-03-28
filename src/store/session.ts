import * as SecureStore from 'expo-secure-store';

type SessionData = {
  token: string;
  userId?: string;
  phone?: string;
};

const SESSION_KEY = 'cleanswift_session_v1';

export async function saveSession(session: SessionData) {
  await SecureStore.setItemAsync(SESSION_KEY, JSON.stringify(session));
}

export async function getSession(): Promise<SessionData | null> {
  const raw = await SecureStore.getItemAsync(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as SessionData;
  } catch {
    return null;
  }
}

export async function clearSession() {
  await SecureStore.deleteItemAsync(SESSION_KEY);
}
