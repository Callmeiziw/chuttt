import { db } from '../../config/database';

export function up() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id          TEXT PRIMARY KEY,
      name        TEXT NOT NULL,
      created_by  TEXT NOT NULL REFERENCES users(id),
      created_at  INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS group_members (
      group_id   TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      user_id    TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      role       TEXT NOT NULL DEFAULT 'member',
      joined_at  INTEGER NOT NULL,
      PRIMARY KEY (group_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS group_key_bundles (
      group_id            TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
      recipient_user_id   TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      encrypted_group_key TEXT NOT NULL,
      key_version         INTEGER NOT NULL DEFAULT 1,
      created_at          INTEGER NOT NULL,
      PRIMARY KEY (group_id, recipient_user_id, key_version)
    );

    CREATE INDEX IF NOT EXISTS idx_gm_user ON group_members(user_id);
    CREATE INDEX IF NOT EXISTS idx_gkb_user ON group_key_bundles(recipient_user_id);
  `);
}
