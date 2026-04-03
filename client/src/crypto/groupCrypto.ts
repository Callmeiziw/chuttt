import * as nacl from 'tweetnacl';
import {
  fromBase64,
  toBase64,
  toUTF8,
  fromUTF8,
  randomNonce,
  randomSecretboxNonce,
  randomBytes,
  encodePayload,
  decodePayload,
} from './utils';

/**
 * Generate a new 32-byte random group symmetric key.
 */
export function generateGroupKey(): Uint8Array {
  return randomBytes(32);
}

/**
 * Encrypt the group key for a specific member using NaCl box.
 * Used when creating a group or adding new members.
 *
 * @param groupKey - 32-byte group symmetric key
 * @param memberPublicKeyB64 - Member's X25519 public key (base64)
 * @param mySecretKey - My (admin's) X25519 secret key
 * @returns base64(nonce || ciphertext)
 */
export function encryptGroupKeyForMember(
  groupKey: Uint8Array,
  memberPublicKeyB64: string,
  mySecretKey: Uint8Array
): string {
  const nonce = randomNonce();
  const memberPublicKey = fromBase64(memberPublicKeyB64);
  const ciphertext = nacl.box(groupKey, nonce, memberPublicKey, mySecretKey);
  return encodePayload(nonce, ciphertext);
}

/**
 * Decrypt the group key bundle received from the server.
 * The bundle was encrypted by the admin with the member's public key.
 *
 * @param encryptedGroupKey - base64(nonce || ciphertext)
 * @param senderPublicKeyB64 - Admin's X25519 public key (base64)
 * @param mySecretKey - My X25519 secret key
 * @returns Decrypted 32-byte group key, or null on failure
 */
export function decryptGroupKey(
  encryptedGroupKey: string,
  senderPublicKeyB64: string,
  mySecretKey: Uint8Array
): Uint8Array | null {
  try {
    const { nonce, ciphertext } = decodePayload(encryptedGroupKey);
    const senderPublicKey = fromBase64(senderPublicKeyB64);
    return nacl.box.open(ciphertext, nonce, senderPublicKey, mySecretKey);
  } catch {
    return null;
  }
}

/**
 * Encrypt a group message using the group's symmetric key (NaCl secretbox).
 *
 * @param text - Plaintext message
 * @param groupKey - 32-byte group symmetric key
 * @returns base64(nonce || ciphertext)
 */
export function encryptGroupMessage(text: string, groupKey: Uint8Array): string {
  const nonce = randomSecretboxNonce();
  const messageBytes = toUTF8(text);
  const ciphertext = nacl.secretbox(messageBytes, nonce, groupKey);
  return encodePayload(nonce, ciphertext);
}

/**
 * Decrypt a group message using the group's symmetric key.
 *
 * @param payload - base64(nonce || ciphertext)
 * @param groupKey - 32-byte group symmetric key
 * @returns Decrypted plaintext, or null on failure
 */
export function decryptGroupMessage(payload: string, groupKey: Uint8Array): string | null {
  try {
    const { nonce, ciphertext } = decodePayload(payload, nacl.secretbox.nonceLength);
    const plaintext = nacl.secretbox.open(ciphertext, nonce, groupKey);
    if (!plaintext) return null;
    return fromUTF8(plaintext);
  } catch {
    return null;
  }
}
