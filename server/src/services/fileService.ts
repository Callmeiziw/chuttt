import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';
import { env } from '../config/env';
import { MessageFileRow } from '../db/schema';

export function saveFileRecord(params: {
  uploaderId: string;
  originalName: string;
  mimeType: string;
  fileSize: number;
  storagePath: string;
  expiresAt?: number | null;
}): MessageFileRow {
  const id = uuidv4();
  const now = Date.now();

  db.prepare(
    `INSERT INTO message_files (id, uploader_id, original_name, mime_type, file_size, storage_path, uploaded_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    params.uploaderId,
    params.originalName,
    params.mimeType,
    params.fileSize,
    params.storagePath,
    now,
    params.expiresAt ?? null
  );

  return db.prepare('SELECT * FROM message_files WHERE id = ?').get(id) as unknown as MessageFileRow;
}

export function getFileRecord(fileId: string): MessageFileRow | undefined {
  return db
    .prepare('SELECT * FROM message_files WHERE id = ?')
    .get(fileId) as unknown as MessageFileRow | undefined;
}

export function deleteFileRecord(fileId: string) {
  const record = getFileRecord(fileId);
  if (!record) return;

  const fullPath = path.resolve(env.UPLOADS_PATH, record.storage_path);
  if (fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }

  db.prepare('DELETE FROM message_files WHERE id = ?').run(fileId);
}
