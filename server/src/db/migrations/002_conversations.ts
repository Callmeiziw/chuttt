import { db } from '../../config/database';

export function up() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS conversations (
      id         TEXT PRIMARY KEY,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS conversation_participants (
      conversation_id TEXT NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
      user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at       INTEGER NOT NULL,
      PRIMARY KEY (conversation_id, user_id)
    );

    CREATE INDEX IF NOT EXISTS idx_cp_user ON conversation_participants(user_id);
    CREATE INDEX IF NOT EXISTS idx_cp_conv ON conversation_participants(conversation_id);
  `);
}
