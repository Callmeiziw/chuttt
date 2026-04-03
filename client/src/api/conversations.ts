import client from './axiosClient';
import { EncryptedMessage } from '../types/message';

export async function getConversationsApi() {
  const res = await client.get('/api/conversations');
  return res.data as {
    id: string;
    otherUser: { userId: string; username: string; publicKey: string };
    lastMessageAt: number | null;
  }[];
}

export async function createConversationApi(recipientUserId: string): Promise<{ conversationId: string }> {
  const res = await client.post('/api/conversations', { recipientUserId });
  return res.data;
}

export async function getMessagesApi(
  conversationId: string,
  before?: number
): Promise<EncryptedMessage[]> {
  const params: Record<string, unknown> = {};
  if (before) params.before = before;
  const res = await client.get(`/api/conversations/${conversationId}/messages`, { params });
  return res.data;
}
