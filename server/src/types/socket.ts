export interface SendMessagePayload {
  conversationId: string;
  ciphertext: string;
  messageType: 'text' | 'file';
  fileId?: string;
  expiresAt?: number | null;
}

export interface SendGroupMessagePayload {
  groupId: string;
  ciphertext: string;
  messageType: 'text' | 'file';
  fileId?: string;
  expiresAt?: number | null;
}

export interface TypingPayload {
  conversationId?: string;
  groupId?: string;
}

export interface MarkReadPayload {
  conversationId?: string;
  groupId?: string;
  upToMessageId: string;
}

export interface ServerAck {
  messageId?: string;
  sentAt?: number;
  error?: string;
}

export interface CallOfferPayload {
  toUserId: string;
  offer: unknown;
}

export interface CallAnswerPayload {
  toUserId: string;
  answer: unknown;
}

export interface CallIceCandidatePayload {
  toUserId: string;
  candidate: unknown;
}

export interface CallEndPayload {
  toUserId: string;
}
