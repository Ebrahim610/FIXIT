// MODEL (service): where Supabase keeps the login session on the phone (A2).
// The session is too big for SecureStore (about 2 KB), so, as the Supabase guide shows:
//   - a random AES-256 key is kept in SecureStore (Android Keystore / iOS Keychain),
//   - the session, encrypted with that key, is kept in AsyncStorage.
// Someone who copies the app's files gets only encrypted text without the key.
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Crypto from 'expo-crypto';
import * as SecureStore from 'expo-secure-store';
import { decryptText, encryptText, KEY_BYTES, keyToHex } from '@/models/services/sessionCrypto';

// SecureStore keys may only use letters, numbers, ".", "-" and "_".
const secureKeyName = (key: string) => `${key.replace(/[^\w.-]/g, '_')}.key`;

export const largeSecureStore = {
  async getItem(key: string): Promise<string | null> {
    const encrypted = await AsyncStorage.getItem(key);
    if (!encrypted) return null;
    const keyHex = await SecureStore.getItemAsync(secureKeyName(key));
    if (!keyHex) return null; // the key is gone, so the session cannot be read: sign in again
    return decryptText(encrypted, keyHex);
  },

  async setItem(key: string, value: string): Promise<void> {
    const encryptionKey = Crypto.getRandomBytes(KEY_BYTES);
    await SecureStore.setItemAsync(secureKeyName(key), keyToHex(encryptionKey));
    await AsyncStorage.setItem(key, encryptText(value, encryptionKey));
  },

  async removeItem(key: string): Promise<void> {
    await AsyncStorage.removeItem(key);
    await SecureStore.deleteItemAsync(secureKeyName(key));
  },
};
