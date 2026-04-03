import * as nacl from 'tweetnacl';
import * as SecureStore from 'expo-secure-store';
import { toBase64, fromBase64, randomBytes } from './utils';

const SECRET_KEY_STORAGE = 'chuttt_secret_key';
const PUBLIC_KEY_STORAGE = 'chuttt_public_key';

export interface KeyPair {
  publicKey: Uint8Array;
  secretKey: Uint8Array;
}

/**
 * Generate a new X25519 keypair and persist it to SecureStore.
 * Called once during registration.
 */
export async function generateAndSaveKeyPair(): Promise<KeyPair> {
  // Use expo-crypto for random seed — avoids tweetnacl's PRNG requirement
  const seed = randomBytes(32);
  const keyPair = nacl.box.keyPair.fromSecretKey(seed);
  await SecureStore.setItemAsync(SECRET_KEY_STORAGE, toBase64(keyPair.secretKey));
  await SecureStore.setItemAsync(PUBLIC_KEY_STORAGE, toBase64(keyPair.publicKey));
  return keyPair;
}

/**
 * Load the keypair from SecureStore.
 * Returns null if no keypair exists (first launch before registration).
 */
export async function loadKeyPair(): Promise<KeyPair | null> {
  const secretB64 = await SecureStore.getItemAsync(SECRET_KEY_STORAGE);
  const publicB64 = await SecureStore.getItemAsync(PUBLIC_KEY_STORAGE);

  if (!secretB64 || !publicB64) return null;

  return {
    secretKey: fromBase64(secretB64),
    publicKey: fromBase64(publicB64),
  };
}

/**
 * Get only the public key as base64 string (to send to server).
 */
export async function getPublicKeyBase64(): Promise<string | null> {
  return await SecureStore.getItemAsync(PUBLIC_KEY_STORAGE);
}

/**
 * Delete keys from secure storage (e.g., on logout/account deletion).
 */
export async function deleteKeyPair(): Promise<void> {
  await SecureStore.deleteItemAsync(SECRET_KEY_STORAGE);
  await SecureStore.deleteItemAsync(PUBLIC_KEY_STORAGE);
}

/**
 * Compute a human-readable safety number (fingerprint) for key verification.
 * Shows a shortened hex representation of the public key.
 */
export function computeFingerprint(publicKeyBase64: string): string {
  const bytes = fromBase64(publicKeyBase64);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  // Format as groups of 5 chars for readability: XXXXX XXXXX XXXXX ...
  return hex.match(/.{1,5}/g)?.join(' ').toUpperCase() ?? hex;
}
