import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth';
import {
  createGroup,
  getUserGroups,
  getGroupMembers,
  getMyGroupKey,
  rotateGroupKeys,
  addGroupMembers,
  removeGroupMember,
  isGroupAdmin,
  isGroupMember,
} from '../services/groupService';
import { getMessages } from '../services/messageService';
import { db } from '../config/database';

const router = Router();

const createGroupSchema = z.object({
  name: z.string().min(1).max(64),
  members: z.array(z.string().uuid()).min(1),
  keyBundles: z.record(z.string()),
});

router.post('/', requireAuth, (req: Request, res: Response) => {
  const result = createGroupSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: result.error.issues[0].message });
    return;
  }

  const group = createGroup(
    result.data.name,
    req.userId!,
    result.data.members,
    result.data.keyBundles
  );

  res.status(201).json({ groupId: group.id });
});

router.get('/', requireAuth, (req: Request, res: Response) => {
  const groups = getUserGroups(req.userId!);
  res.json(groups.map((g) => ({
    id: g.id,
    name: g.name,
    createdBy: g.created_by,
    createdAt: g.created_at,
  })));
});

router.get('/:id', requireAuth, (req: Request, res: Response) => {
  if (!isGroupMember(req.params.id, req.userId!)) {
    res.status(403).json({ error: 'Not a member' });
    return;
  }

  const members = getGroupMembers(req.params.id);
  const group = db.prepare('SELECT * FROM groups WHERE id = ?').get(req.params.id) as unknown as {
    id: string; name: string; created_by: string; created_at: number;
  } | undefined;

  if (!group) {
    res.status(404).json({ error: 'Group not found' });
    return;
  }

  res.json({
    id: group.id,
    name: group.name,
    members: members.map((m) => ({
      userId: m.user_id,
      username: m.username,
      publicKey: m.public_key,
      role: m.role,
    })),
  });
});

router.get('/:id/my-key', requireAuth, (req: Request, res: Response) => {
  if (!isGroupMember(req.params.id, req.userId!)) {
    res.status(403).json({ error: 'Not a member' });
    return;
  }

  const bundle = getMyGroupKey(req.params.id, req.userId!);
  if (!bundle) {
    res.status(404).json({ error: 'Key bundle not found' });
    return;
  }

  res.json({
    encryptedGroupKey: bundle.encrypted_group_key,
    keyVersion: bundle.key_version,
  });
});

router.get('/:id/messages', requireAuth, (req: Request, res: Response) => {
  if (!isGroupMember(req.params.id, req.userId!)) {
    res.status(403).json({ error: 'Not a member' });
    return;
  }

  const before = req.query.before ? Number(req.query.before) : null;
  const limit = Math.min(Number(req.query.limit ?? 50), 100);

  const messages = getMessages(req.params.id, before, limit);
  res.json(messages.reverse().map((m) => ({
    messageId: m.id,
    groupId: req.params.id,
    senderId: m.sender_id,
    ciphertext: m.ciphertext,
    messageType: m.message_type,
    fileId: m.file_id,
    sentAt: m.sent_at,
    expiresAt: m.expires_at,
  })));
});

const addMembersSchema = z.object({
  addUserIds: z.array(z.string().uuid()),
  keyBundles: z.record(z.string()),
});

router.put('/:id/members', requireAuth, (req: Request, res: Response) => {
  if (!isGroupAdmin(req.params.id, req.userId!)) {
    res.status(403).json({ error: 'Admin only' });
    return;
  }

  const result = addMembersSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: result.error.issues[0].message });
    return;
  }

  addGroupMembers(req.params.id, result.data.addUserIds, result.data.keyBundles, 1);
  res.json({ success: true });
});

router.delete('/:id/members/:userId', requireAuth, (req: Request, res: Response) => {
  if (!isGroupAdmin(req.params.id, req.userId!)) {
    res.status(403).json({ error: 'Admin only' });
    return;
  }

  removeGroupMember(req.params.id, req.params.userId);
  res.json({ success: true });
});

const rotateKeysSchema = z.object({
  keyBundles: z.record(z.string()),
  keyVersion: z.number().int().positive(),
});

router.put('/:id/keys', requireAuth, (req: Request, res: Response) => {
  if (!isGroupAdmin(req.params.id, req.userId!)) {
    res.status(403).json({ error: 'Admin only' });
    return;
  }

  const result = rotateKeysSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: result.error.issues[0].message });
    return;
  }

  rotateGroupKeys(req.params.id, result.data.keyBundles, result.data.keyVersion);
  res.json({ success: true });
});

export default router;
