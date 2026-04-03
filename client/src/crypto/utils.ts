import * as nacl from 'tweetnacl';
import { encodeBase64, decodeBase64 } from 'tweetnacl-util';
import * as ExpoCrypto from 'expo-crypto';

/**
 * Uint8Array.from() forces a fresh JS-land array, bypassing JSI/native boundary
 * issues where instanceof Uint8Array fails with RN new architecture (JSI).
 */

export function toBase64(bytes: Uint8Array): string {
  return encodeBase64(bytes);
}

export function fromBase64(str: string): Uint8Array {
  return Uint8Array.from(decodeBase64(str));
}

export function toUTF8(str: string): Uint8Array {
  return Uint8Array.from(new TextEncoder().encode(str));
}

export function fromUTF8(bytes: Uint8Array): string {
  return new TextDecoder().decode(bytes);
}

/**
 * Generate cryptographically secure random bytes via expo-crypto.
 * Uint8Array.from() ensures the result is a pure JS-land Uint8Array
 * that passes tweetnacl's instanceof check.
 */
export function randomBytes(n: number): Uint8Array {
  const buf = new Uint8Array(n);
  ExpoCrypto.getRandomValues(buf);
  return Uint8Array.from(buf);
}

export function randomNonce(): Uint8Array {
  return randomBytes(nacl.box.nonceLength); // 24 bytes
}

export function randomSecretboxNonce(): Uint8Array {
  return randomBytes(nacl.secretbox.nonceLength); // 24 bytes
}

export function concatBytes(a: Uint8Array, b: Uint8Array): Uint8Array {
  const result = new Uint8Array(a.length + b.length);
  result.set(a, 0);
  result.set(b, a.length);
  return result;
}

export function encodePayload(nonce: Uint8Array, ciphertext: Uint8Array): string {
  return toBase64(concatBytes(nonce, ciphertext));
}

export function decodePayload(
  payload: string,
  nonceLength: number = nacl.box.nonceLength
): { nonce: Uint8Array; ciphertext: Uint8Array } {
  const combined = fromBase64(payload);
  return {
    nonce: Uint8Array.from(combined.slice(0, nonceLength)),
    ciphertext: Uint8Array.from(combined.slice(nonceLength)),
  };
}
