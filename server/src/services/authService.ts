import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../config/database';
import { env } from '../config/env';
import { UserRow } from '../db/schema';

const BCRYPT_ROUNDS = 12;

export async function registerUser(
  username: string,
  password: string,
  publicKey: string
): Promise<{ userId: string; token: string }> {
  const existing = db
    .prepare('SELECT id FROM users WHERE username = ?')
    .get(username);
  if (existing) {
    throw new Error('USERNAME_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const userId = uuidv4();

  db.prepare(
    'INSERT INTO users (id, username, password_hash, public_key, created_at) VALUES (?, ?, ?, ?, ?)'
  ).run(userId, username, passwordHash, publicKey, Date.now());

  const token = signToken(userId);
  return { userId, token };
}

export async function loginUser(
  username: string,
  password: string
): Promise<{ userId: string; token: string; publicKey: string }> {
  const user = db
    .prepare('SELECT * FROM users WHERE username = ?')
    .get(username) as unknown as UserRow | undefined;

  if (!user) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new Error('INVALID_CREDENTIALS');
  }

  const token = signToken(user.id);
  return { userId: user.id, token, publicKey: user.public_key };
}

function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}
