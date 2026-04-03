import client from './axiosClient';
import { User } from '../types/user';

export async function searchUsers(query: string): Promise<User[]> {
  const res = await client.get('/api/users/search', { params: { q: query } });
  return res.data;
}

export async function getUserKey(username: string): Promise<User> {
  const res = await client.get(`/api/users/${username}/key`);
  return res.data;
}
