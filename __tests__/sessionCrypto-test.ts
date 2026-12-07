import { decryptText, encryptText, KEY_BYTES, keyToHex } from '@/models/services/sessionCrypto';

const key = Uint8Array.from({ length: KEY_BYTES }, (_, i) => i);
const otherKey = Uint8Array.from({ length: KEY_BYTES }, (_, i) => 255 - i);
const session = JSON.stringify({ access_token: 'eyJhbGciOi.secret', user: { email: 'shehta@yahoo.com' } });

describe('session encryption', () => {
  it('gets the same session back with the right key', () => {
    expect(decryptText(encryptText(session, key), keyToHex(key))).toBe(session);
  });

  it('does not store the token as readable text', () => {
    const encrypted = encryptText(session, key);
    expect(encrypted).not.toContain('secret');
    expect(encrypted).toMatch(/^[0-9a-f]+$/);
  });

  it('cannot be read with another key', () => {
    expect(decryptText(encryptText(session, key), keyToHex(otherKey))).not.toBe(session);
  });
});
