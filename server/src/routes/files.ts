import { Router, Request, Response } from 'express';
import multer from 'multer';
import * as path from 'path';
import * as fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { requireAuth } from '../middleware/auth';
import { saveFileRecord, getFileRecord } from '../services/fileService';
import { db } from '../config/database';
import { env } from '../config/env';

const router = Router();

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, path.resolve(env.UPLOADS_PATH));
  },
  filename: (_req, _file, cb) => {
    // Use UUID as filename — content is encrypted so original name doesn't matter
    cb(null, uuidv4());
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB max
});

router.post('/upload', requireAuth, upload.single('file'), (req: Request, res: Response) => {
  if (!req.file) {
    res.status(400).json({ error: 'No file provided' });
    return;
  }

  const originalName = String(req.body.originalName ?? 'encrypted_file');
  const mimeType = String(req.body.mimeType ?? 'application/octet-stream');

  const record = saveFileRecord({
    uploaderId: req.userId!,
    originalName,
    mimeType,
    fileSize: req.file.size,
    storagePath: req.file.filename,
    expiresAt: req.body.expiresAt ? Number(req.body.expiresAt) : null,
  });

  res.status(201).json({ fileId: record.id });
});

router.get('/:fileId', requireAuth, (req: Request, res: Response) => {
  const record = getFileRecord(req.params.fileId);
  if (!record) {
    res.status(404).json({ error: 'File not found' });
    return;
  }

  // Check that the requesting user is a participant of the conversation that references this file
  const hasAccess = db
    .prepare(
      `SELECT 1 FROM messages m
       JOIN conversation_participants cp ON cp.conversation_id = m.conversation_id AND cp.user_id = ?
       WHERE m.file_id = ?
       UNION
       SELECT 1 FROM messages m
       JOIN group_members gm ON gm.group_id = m.conversation_id AND gm.user_id = ?
       WHERE m.file_id = ? AND m.is_group = 1`
    )
    .get(req.userId!, record.id, req.userId!, record.id);

  // Also allow the uploader themselves
  const isUploader = record.uploader_id === req.userId!;

  if (!hasAccess && !isUploader) {
    res.status(403).json({ error: 'Access denied' });
    return;
  }

  const fullPath = path.resolve(env.UPLOADS_PATH, record.storage_path);
  if (!fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'File not found on disk' });
    return;
  }

  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Length', record.file_size);
  fs.createReadStream(fullPath).pipe(res);
});

export default router;
