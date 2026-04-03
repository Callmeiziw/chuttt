import client from './axiosClient';
import { Group, GroupDetail } from '../types/group';
import { EncryptedMessage } from '../types/message';

export async function createGroupApi(
  name: string,
  members: string[],
  keyBundles: Record<string, string>
): Promise<{ groupId: string }> {
  const res = await client.post('/api/groups', { name, members, keyBundles });
  return res.data;
}

export async function getGroupsApi(): Promise<Group[]> {
  const res = await client.get('/api/groups');
  return res.data;
}

export async function getGroupDetailApi(groupId: string): Promise<GroupDetail> {
  const res = await client.get(`/api/groups/${groupId}`);
  return res.data;
}

export async function getMyGroupKeyApi(
  groupId: string
): Promise<{ encryptedGroupKey: string; keyVersion: number }> {
  const res = await client.get(`/api/groups/${groupId}/my-key`);
  return res.data;
}

export async function getGroupMessagesApi(
  groupId: string,
  before?: number
): Promise<EncryptedMessage[]> {
  const params: Record<string, unknown> = {};
  if (before) params.before = before;
  const res = await client.get(`/api/groups/${groupId}/messages`, { params });
  return res.data;
}

export async function rotateGroupKeysApi(
  groupId: string,
  keyBundles: Record<string, string>,
  keyVersion: number
): Promise<void> {
  await client.put(`/api/groups/${groupId}/keys`, { keyBundles, keyVersion });
}
