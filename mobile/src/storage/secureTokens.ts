import { Platform } from 'react-native';

const TOKEN_KEY = 'montra_access_token';
const USER_KEY = 'montra_user_profile';

async function getSecureStore() {
  if (Platform.OS === 'web') return null;
  return import('expo-secure-store');
}

export async function saveAuthToken(token: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      if (token) window.localStorage.setItem(TOKEN_KEY, token);
      else window.localStorage.removeItem(TOKEN_KEY);
    }
    return;
  }
  try {
    const SecureStore = await getSecureStore();
    if (!SecureStore) return;
    if (token) {
      await SecureStore.setItemAsync(TOKEN_KEY, token);
    } else {
      await SecureStore.deleteItemAsync(TOKEN_KEY);
    }
  } catch (err) {
    console.warn('SecureStore saveAuthToken failed:', err);
  }
}

export async function loadAuthToken(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_KEY) : null;
  }
  try {
    const SecureStore = await getSecureStore();
    return SecureStore ? await SecureStore.getItemAsync(TOKEN_KEY) : null;
  } catch (err) {
    console.warn('SecureStore loadAuthToken failed:', err);
    return null;
  }
}

export async function saveStoredUser(json: string | null): Promise<void> {
  if (Platform.OS === 'web') {
    if (typeof window !== 'undefined') {
      if (json) window.localStorage.setItem(USER_KEY, json);
      else window.localStorage.removeItem(USER_KEY);
    }
    return;
  }
  try {
    const SecureStore = await getSecureStore();
    if (!SecureStore) return;
    if (json) {
      await SecureStore.setItemAsync(USER_KEY, json);
    } else {
      await SecureStore.deleteItemAsync(USER_KEY);
    }
  } catch (err) {
    console.warn('SecureStore saveStoredUser failed:', err);
  }
}

export async function loadStoredUser(): Promise<string | null> {
  if (Platform.OS === 'web') {
    return typeof window !== 'undefined' ? window.localStorage.getItem(USER_KEY) : null;
  }
  try {
    const SecureStore = await getSecureStore();
    return SecureStore ? await SecureStore.getItemAsync(USER_KEY) : null;
  } catch (err) {
    console.warn('SecureStore loadStoredUser failed:', err);
    return null;
  }
}
