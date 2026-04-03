import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface AuthStore {
  userId: string | null;
  username: string | null;
  token: string | null;
  publicKey: string | null;
  isLoaded: boolean;

  setAuth: (userId: string, username: string, token: string, publicKey: string) => Promise<void>;
  loadAuth: () => Promise<void>;
  clearAuth: () => Promise<void>;
}

export const useAuthStore = create<AuthStore>((set) => ({
  userId: null,
  username: null,
  token: null,
  publicKey: null,
  isLoaded: false,

  setAuth: async (userId, username, token, publicKey) => {
    await AsyncStorage.multiSet([
      ['auth_token', token],
      ['auth_userId', userId],
      ['auth_username', username],
      ['auth_publicKey', publicKey],
    ]);
    set({ userId, username, token, publicKey });
  },

  loadAuth: async () => {
    const values = await AsyncStorage.multiGet([
      'auth_token',
      'auth_userId',
      'auth_username',
      'auth_publicKey',
    ]);
    const [token, userId, username, publicKey] = values.map(([, v]) => v);
    set({ token, userId, username, publicKey, isLoaded: true });
  },

  clearAuth: async () => {
    await AsyncStorage.multiRemove(['auth_token', 'auth_userId', 'auth_username', 'auth_publicKey']);
    set({ userId: null, username: null, token: null, publicKey: null });
  },
}));
