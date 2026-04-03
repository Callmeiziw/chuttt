import { db } from '../../config/database';

export function up() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS message_files (
      id            TEXT PRIMARY KEY,
      uploader_id   TEXT NOT NULL REFERENCES users(id),
      original_name TEXT NOT NULL,
      mime_type     TEXT NOT NULL,
      file_size     INTEGER NOT NULL,
      storage_path  TEXT NOT NULL,
      uploaded_at   INTEGER NOT NULL,
      expires_at    INTEGER
    );

    CREATE TABLE IF NOT EXISTS messages (
      id              TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      sender_id       TEXT NOT NULL REFERENCES users(id),
      ciphertext      TEXT NOT NULL,
      message_type    TEXT NOT NULL DEFAULT 'text',
      file_id         TEXT REFERENCES message_files(id),
      sent_at         INTEGER NOT NULL,
      expires_at      INTEGER,
      is_group        INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_messages_conv ON messages(conversation_id, sent_at);
    CREATE INDEX IF NOT EXISTS idx_messages_expires ON messages(expires_at) WHERE expires_at IS NOT NULL;
  `);
}
