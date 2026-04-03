import { Router, Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { z } from 'zod';
import { db } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { getMessages } from '../services/messageService';

const router = Router();

router.get('/', requireAuth, (req: Request, res: Response) => {
  const conversations = db
    .prepare(
      `SELECT c.id, cp2.user_id as other_user_id, u.username as other_username, u.public_key as other_public_key,
              MAX(m.sent_at) as last_message_at
       FROM conversations c
       JOIN conversation_participants cp ON cp.conversation_id = c.id AND cp.user_id = ?
       JOIN conversation_participants cp2 ON cp2.conversation_id = c.id AND cp2.user_id != ?
       JOIN users u ON u.id = cp2.user_id
       LEFT JOIN messages m ON m.conversation_id = c.id
       GROUP BY c.id
       ORDER BY last_message_at DESC`
    )
    .all(req.userId!, req.userId!) as unknown as {
      id: string;
      other_user_id: string;
      other_username: string;
      other_public_key: string;
      last_message_at: number | null;
    }[];

  res.json(
    conversations.map((c) => ({
      id: c.id,
      otherUser: {
        userId: c.other_user_id,
        username: c.other_username,
        publicKey: c.other_public_key,
      },
      lastMessageAt: c.last_message_at,
    }))
  );
});

const createConvSchema = z.object({
  recipientUserId: z.string().uuid(),
});

router.post('/', requireAuth, (req: Request, res: Response) => {
  const result = createConvSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: 'Invalid recipientUserId' });
    return;
  }

  const { recipientUserId } = result.data;
  const userId = req.userId!;

  if (recipientUserId === userId) {
    res.status(400).json({ error: 'Cannot create conversation with yourself' });
    return;
  }

  const existing = db
    .prepare(
      `SELECT c.id FROM conversations c
       JOIN conversation_participants cp1 ON cp1.conversation_id = c.id AND cp1.user_id = ?
       JOIN conversation_participants cp2 ON cp2.conversation_id = c.id AND cp2.user_id = ?`
    )
    .get(userId, recipientUserId) as unknown as { id: string } | undefined;

  if (existing) {
    res.json({ conversationId: existing.id });
    return;
  }

  const convId = uuidv4();
  const now = Date.now();

  db.prepare('INSERT INTO conversations (id, created_at) VALUES (?, ?)').run(convId, now);
  db.prepare(
    'INSERT INTO conversation_participants (conversation_id, user_id, joined_at) VALUES (?, ?, ?)'
  ).run(convId, userId, now);
  db.prepare(
    'INSERT INTO conversation_participants (conversation_id, user_id, joined_at) VALUES (?, ?, ?)'
  ).run(convId, recipientUserId, now);

  res.status(201).json({ conversationId: convId });
});

router.get('/:id/messages', requireAuth, (req: Request, res: Response) => {
  const participant = db
    .prepare(
      'SELECT 1 FROM conversation_participants WHERE conversation_id = ? AND user_id = ?'
    )
    .get(req.params.id, req.userId!);

  if (!participant) {
    res.status(403).json({ error: 'Not a participant' });
    return;
  }

  const before = req.query.before ? Number(req.query.before) : null;
  const limit = Math.min(Number(req.query.limit ?? 50), 100);

  const messages = getMessages(req.params.id, before, limit);
  res.json(messages.reverse().map((m) => ({
    messageId: m.id,
    conversationId: m.conversation_id,
    senderId: m.sender_id,
    ciphertext: m.ciphertext,
    messageType: m.message_type,
    fileId: m.file_id,
    sentAt: m.sent_at,
    expiresAt: m.expires_at,
  })));
});

export default router;
