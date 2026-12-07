// MODEL (service): AES-256 encryption for the saved login session. Pure functions, so they are unit tested.
// CTR mode as in the Supabase guide; every save uses a brand-new random key, so the counter never repeats with a key.
import * as aesjs from 'aes-js';

export const KEY_BYTES = 32; // 256-bit key

// Returns the encrypted text as hex.
export function encryptText(text: string, key: Uint8Array): string {
  const cipher = new aesjs.ModeOfOperation.ctr(key, new aesjs.Counter(1));
  return aesjs.utils.hex.fromBytes(cipher.encrypt(aesjs.utils.utf8.toBytes(text)));
}

export function decryptText(encryptedHex: string, keyHex: string): string {
  const cipher = new aesjs.ModeOfOperation.ctr(aesjs.utils.hex.toBytes(keyHex), new aesjs.Counter(1));
  return aesjs.utils.utf8.fromBytes(cipher.decrypt(aesjs.utils.hex.toBytes(encryptedHex)));
}

export const keyToHex = (key: Uint8Array) => aesjs.utils.hex.fromBytes(key);
