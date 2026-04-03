import client from './axiosClient';

export async function registerApi(username: string, password: string, publicKey: string) {
  const res = await client.post('/api/auth/register', { username, password, publicKey });
  return res.data as { userId: string; token: string };
}

export async function loginApi(username: string, password: string) {
  const res = await client.post('/api/auth/login', { username, password });
  return res.data as { userId: string; token: string; publicKey: string };
}
