import { Router, Request, Response } from 'express';
import { db } from '../config/database';
import { requireAuth } from '../middleware/auth';
import { UserRow } from '../db/schema';

const router = Router();

router.get('/search', requireAuth, (req: Request, res: Response) => {
  const q = String(req.query.q ?? '').trim();
  if (!q || q.length < 2) {
    res.status(400).json({ error: 'Query too short' });
    return;
  }

  const users = db
    .prepare(
      `SELECT id, username, public_key FROM users
       WHERE username LIKE ? AND id != ?
       LIMIT 20`
    )
    .all(`%${q}%`, req.userId!) as unknown as Pick<UserRow, 'id' | 'username' | 'public_key'>[];

  res.json(users.map((u) => ({ userId: u.id, username: u.username, publicKey: u.public_key })));
});

router.get('/:username/key', requireAuth, (req: Request, res: Response) => {
  const user = db
    .prepare('SELECT id, username, public_key FROM users WHERE username = ?')
    .get(req.params.username) as unknown as Pick<UserRow, 'id' | 'username' | 'public_key'> | undefined;

  if (!user) {
    res.status(404).json({ error: 'User not found' });
    return;
  }

  res.json({ userId: user.id, username: user.username, publicKey: user.public_key });
});

export default router;
