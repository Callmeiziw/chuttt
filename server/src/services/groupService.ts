import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';
import { GroupRow, GroupMemberRow, GroupKeyBundleRow } from '../db/schema';

export function createGroup(
  name: string,
  createdBy: string,
  members: string[],
  keyBundles: Record<string, string>
): GroupRow {
  const groupId = uuidv4();
  const now = Date.now();

  db.prepare(
    'INSERT INTO groups (id, name, created_by, created_at) VALUES (?, ?, ?, ?)'
  ).run(groupId, name, createdBy, now);

  const insertMember = db.prepare(
    'INSERT INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)'
  );
  const insertKey = db.prepare(
    `INSERT INTO group_key_bundles (group_id, recipient_user_id, encrypted_group_key, key_version, created_at)
     VALUES (?, ?, ?, 1, ?)`
  );

  const allMembers = Array.from(new Set([createdBy, ...members]));

  for (const userId of allMembers) {
    const role = userId === createdBy ? 'admin' : 'member';
    insertMember.run(groupId, userId, role, now);
    if (keyBundles[userId]) {
      insertKey.run(groupId, userId, keyBundles[userId], now);
    }
  }

  return db.prepare('SELECT * FROM groups WHERE id = ?').get(groupId) as unknown as GroupRow;
}

export function getUserGroups(userId: string): GroupRow[] {
  return db
    .prepare(
      `SELECT g.* FROM groups g
       JOIN group_members gm ON gm.group_id = g.id
       WHERE gm.user_id = ?
       ORDER BY g.created_at DESC`
    )
    .all(userId) as unknown as GroupRow[];
}

export function getGroupMembers(groupId: string): (GroupMemberRow & { username: string; public_key: string })[] {
  return db
    .prepare(
      `SELECT gm.*, u.username, u.public_key
       FROM group_members gm
       JOIN users u ON u.id = gm.user_id
       WHERE gm.group_id = ?`
    )
    .all(groupId) as unknown as (GroupMemberRow & { username: string; public_key: string })[];
}

export function getMyGroupKey(groupId: string, userId: string): GroupKeyBundleRow | undefined {
  return db
    .prepare(
      `SELECT * FROM group_key_bundles
       WHERE group_id = ? AND recipient_user_id = ?
       ORDER BY key_version DESC
       LIMIT 1`
    )
    .get(groupId, userId) as unknown as GroupKeyBundleRow | undefined;
}

export function rotateGroupKeys(
  groupId: string,
  keyBundles: Record<string, string>,
  keyVersion: number
) {
  const now = Date.now();
  const insertKey = db.prepare(
    `INSERT OR REPLACE INTO group_key_bundles (group_id, recipient_user_id, encrypted_group_key, key_version, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );

  for (const [userId, encKey] of Object.entries(keyBundles)) {
    insertKey.run(groupId, userId, encKey, keyVersion, now);
  }
}

export function addGroupMembers(
  groupId: string,
  userIds: string[],
  keyBundles: Record<string, string>,
  keyVersion: number
) {
  const now = Date.now();
  const insertMember = db.prepare(
    `INSERT OR IGNORE INTO group_members (group_id, user_id, role, joined_at) VALUES (?, ?, 'member', ?)`
  );
  const insertKey = db.prepare(
    `INSERT OR REPLACE INTO group_key_bundles (group_id, recipient_user_id, encrypted_group_key, key_version, created_at)
     VALUES (?, ?, ?, ?, ?)`
  );

  for (const userId of userIds) {
    insertMember.run(groupId, userId, now);
    if (keyBundles[userId]) {
      insertKey.run(groupId, userId, keyBundles[userId], keyVersion, now);
    }
  }
}

export function removeGroupMember(groupId: string, userId: string) {
  db.prepare('DELETE FROM group_members WHERE group_id = ? AND user_id = ?').run(groupId, userId);
}

export function isGroupMember(groupId: string, userId: string): boolean {
  const row = db
    .prepare('SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?')
    .get(groupId, userId);
  return !!row;
}

export function isGroupAdmin(groupId: string, userId: string): boolean {
  const row = db
    .prepare("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ? AND role = 'admin'")
    .get(groupId, userId);
  return !!row;
}
