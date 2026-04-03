export interface EncryptedMessage {
  messageId: string;
  conversationId?: string;
  groupId?: string;
  senderId: string;
  ciphertext: string;
  messageType: 'text' | 'file';
  fileId?: string | null;
  sentAt: number;
  expiresAt?: number | null;
}

export interface DecryptedMessage {
  id: string;
  conversationId: string;
  groupId?: string;
  senderId: string;
  text: string;
  messageType: 'text' | 'file';
  fileId?: string | null;
  mimeType?: string;
  localUri?: string;
  sentAt: number;
  expiresAt?: number | null;
}

export interface FileKeyMessage {
  fileId: string;
  fileKey: string; // base64url 32-byte key
  mimeType: string;
  originalName: string;
}

export type TTLPreset = 5000 | 30000 | 300000 | 3600000 | 86400000 | 604800000 | null;

export const TTL_PRESETS: { label: string; value: TTLPreset }[] = [
  { label: '5 sec', value: 5000 },
  { label: '30 sec', value: 30000 },
  { label: '5 min', value: 300000 },
  { label: '1 heure', value: 3600000 },
  { label: '24h', value: 86400000 },
  { label: '7 jours', value: 604800000 },
  { label: 'Jamais', value: null },
];
