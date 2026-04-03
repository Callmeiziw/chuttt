import * as nacl from 'tweetnacl';
import {
  toBase64,
  fromBase64,
  randomBytes,
  randomSecretboxNonce,
  concatBytes,
} from './utils';
import { FileKeyMessage } from '../types/message';

export interface EncryptedFileResult {
  encryptedBytes: Uint8Array; // nonce || ciphertext
  fileKey: string;            // base64 32-byte key
}

/**
 * Encrypt a file's raw bytes.
 * Returns encrypted blob + the ephemeral key (to be sent in the message).
 */
export function encryptFile(fileBytes: Uint8Array): EncryptedFileResult {
  const fileKey = randomBytes(32);
  const nonce = randomSecretboxNonce();
  const ciphertext = nacl.secretbox(fileBytes, nonce, fileKey);
  const encryptedBytes = concatBytes(nonce, ciphertext);

  return {
    encryptedBytes,
    fileKey: toBase64(fileKey),
  };
}

/**
 * Decrypt an encrypted file blob.
 *
 * @param encryptedBytes - nonce (24 bytes) + ciphertext
 * @param fileKeyB64 - base64 32-byte key from the message
 * @returns Decrypted file bytes, or null on failure
 */
export function decryptFile(
  encryptedBytes: Uint8Array,
  fileKeyB64: string
): Uint8Array | null {
  try {
    const nonce = encryptedBytes.slice(0, nacl.secretbox.nonceLength);
    const ciphertext = encryptedBytes.slice(nacl.secretbox.nonceLength);
    const fileKey = fromBase64(fileKeyB64);
    return nacl.secretbox.open(ciphertext, nonce, fileKey);
  } catch {
    return null;
  }
}

/**
 * Serialize a FileKeyMessage to JSON string for embedding in a message body.
 */
export function serializeFileKeyMessage(msg: FileKeyMessage): string {
  return JSON.stringify(msg);
}

/**
 * Parse a FileKeyMessage from a decrypted message body.
 */
export function parseFileKeyMessage(text: string): FileKeyMessage | null {
  try {
    const parsed = JSON.parse(text);
    if (parsed.fileId && parsed.fileKey && parsed.mimeType) {
      return parsed as FileKeyMessage;
    }
    return null;
  } catch {
    return null;
  }
}
