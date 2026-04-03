import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { registerUser, loginUser } from '../services/authService';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

const registerSchema = z.object({
  username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/),
  password: z.string().min(8).max(128),
  publicKey: z.string().min(40).max(60), // base64url X25519 key ~44 chars
});

const loginSchema = z.object({
  username: z.string(),
  password: z.string(),
});

router.post('/register', authLimiter, async (req: Request, res: Response) => {
  const result = registerSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: result.error.issues[0].message });
    return;
  }

  try {
    const { userId, token } = await registerUser(
      result.data.username,
      result.data.password,
      result.data.publicKey
    );
    res.status(201).json({ userId, token });
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'USERNAME_TAKEN') {
      res.status(409).json({ error: 'Username already taken' });
    } else {
      throw err;
    }
  }
});

router.post('/login', authLimiter, async (req: Request, res: Response) => {
  const result = loginSchema.safeParse(req.body);
  if (!result.success) {
    res.status(400).json({ error: 'Invalid input' });
    return;
  }

  try {
    const data = await loginUser(result.data.username, result.data.password);
    res.json(data);
  } catch (err: unknown) {
    if (err instanceof Error && err.message === 'INVALID_CREDENTIALS') {
      res.status(401).json({ error: 'Invalid username or password' });
    } else {
      throw err;
    }
  }
});

export default router;
