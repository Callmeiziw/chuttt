import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';
import { MessageRow } from '../db/schema';

export function persistMessage(params: {
  conversationId: string;
  senderId: string;
  ciphertext: string;
  messageType: 'text' | 'file';
  fileId?: string | null;
  expiresAt?: number | null;
  isGroup?: boolean;
}): MessageRow {
  const id = uuidv4();
  const now = Date.now();

  db.prepare(
    `INSERT INTO messages (id, conversation_id, sender_id, ciphertext, message_type, file_id, sent_at, expires_at, is_group)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    params.conversationId,
    params.senderId,
    params.ciphertext,
    params.messageType,
    params.fileId ?? null,
    now,
    params.expiresAt ?? null,
    params.isGroup ? 1 : 0
  );

  return db.prepare('SELECT * FROM messages WHERE id = ?').get(id) as unknown as MessageRow;
}

export function getMessages(
  conversationId: string,
  before: number | null,
  limit = 50
): MessageRow[] {
  const now = Date.now();
  if (before) {
    return db
      .prepare(
        `SELECT * FROM messages
         WHERE conversation_id = ?
           AND sent_at < ?
           AND (expires_at IS NULL OR expires_at > ?)
         ORDER BY sent_at DESC
         LIMIT ?`
      )
      .all(conversationId, before, now, limit) as unknown as MessageRow[];
  }
  return db
    .prepare(
      `SELECT * FROM messages
       WHERE conversation_id = ?
         AND (expires_at IS NULL OR expires_at > ?)
       ORDER BY sent_at DESC
       LIMIT ?`
    )
    .all(conversationId, now, limit) as unknown as MessageRow[];
}

export function deleteMessage(messageId: string) {
  db.prepare('DELETE FROM messages WHERE id = ?').run(messageId);
}
