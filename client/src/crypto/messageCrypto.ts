import * as nacl from 'tweetnacl';
import { fromBase64, toUTF8, fromUTF8, randomNonce, encodePayload, decodePayload } from './utils';

/**
 * Encrypt a text message for a 1-to-1 conversation using NaCl box.
 *
 * @param text - Plaintext message
 * @param recipientPublicKeyB64 - Recipient's X25519 public key (base64)
 * @param mySecretKey - My X25519 secret key
 * @returns base64url(nonce || ciphertext)
 */
export function encryptMessage(
  text: string,
  recipientPublicKeyB64: string,
  mySecretKey: Uint8Array
): string {
  const nonce = randomNonce();
  const recipientPublicKey = fromBase64(recipientPublicKeyB64);
  const messageBytes = toUTF8(text);

  const ciphertext = nacl.box(messageBytes, nonce, recipientPublicKey, mySecretKey);
  return encodePayload(nonce, ciphertext);
}

/**
 * Decrypt a 1-to-1 message.
 *
 * @param payload - base64url(nonce || ciphertext)
 * @param senderPublicKeyB64 - Sender's X25519 public key (base64)
 * @param mySecretKey - My X25519 secret key
 * @returns Decrypted plaintext, or null if decryption fails
 */
export function decryptMessage(
  payload: string,
  senderPublicKeyB64: string,
  mySecretKey: Uint8Array
): string | null {
  try {
    const { nonce, ciphertext } = decodePayload(payload);
    const senderPublicKey = fromBase64(senderPublicKeyB64);

    const plaintext = nacl.box.open(ciphertext, nonce, senderPublicKey, mySecretKey);
    if (!plaintext) return null;

    return fromUTF8(plaintext);
  } catch {
    return null;
  }
}
