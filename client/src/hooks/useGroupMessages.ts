import { useEffect, useState } from 'react';
import { useGroupStore } from '../store/useGroupStore';
import { useKeyStore } from '../store/useKeyStore';
import { useAuthStore } from '../store/useAuthStore';
import { getGroupMessagesApi, getMyGroupKeyApi } from '../api/groups';
import { getUserKey } from '../api/contacts';
import { loadKeyPair } from '../crypto/keyManager';
import { decryptGroupKey, decryptGroupMessage } from '../crypto/groupCrypto';
import { parseFileKeyMessage } from '../crypto/fileCrypto';
import { DecryptedMessage } from '../types/message';
import { GroupMember } from '../types/group';

export function useGroupMessages(groupId: string, members: GroupMember[]) {
  const [loading, setLoading] = useState(false);
  const { setMessages } = useGroupStore();
  const messages = useGroupStore((s) => s.messages[groupId] ?? []);
  const { cacheGroupKey, getGroupKey, cachePublicKey, getPublicKey } = useKeyStore();
  const myUserId = useAuthStore((s) => s.userId)!;

  useEffect(() => {
    loadMessages();
  }, [groupId]);

  async function getOrFetchGroupKey(): Promise<Uint8Array | null> {
    const cached = getGroupKey(groupId);
    if (cached) return cached.key;

    const keyPair = await loadKeyPair();
    if (!keyPair) return null;

    try {
      const bundle = await getMyGroupKeyApi(groupId);

      for (const member of members) {
        if (member.role === 'admin') {
          const groupKey = decryptGroupKey(bundle.encryptedGroupKey, member.publicKey, keyPair.secretKey);
          if (groupKey) {
            cacheGroupKey(groupId, groupKey, bundle.keyVersion);
            return groupKey;
          }
        }
      }

      for (const member of members) {
        const groupKey = decryptGroupKey(bundle.encryptedGroupKey, member.publicKey, keyPair.secretKey);
        if (groupKey) {
          cacheGroupKey(groupId, groupKey, bundle.keyVersion);
          return groupKey;
        }
      }

      return null;
    } catch {
      return null;
    }
  }

  async function loadMessages() {
    setLoading(true);
    try {
      const groupKey = await getOrFetchGroupKey();
      if (!groupKey) return;

      const encrypted = await getGroupMessagesApi(groupId);
      const decrypted: DecryptedMessage[] = [];

      for (const msg of encrypted) {
        const text = decryptGroupMessage(msg.ciphertext, groupKey);
        const decryptedText = text ?? '[Message chiffré illisible]';

        let mimeType: string | undefined;
        if (msg.messageType === 'file' && decryptedText) {
          mimeType = parseFileKeyMessage(decryptedText)?.mimeType;
        }

        decrypted.push({
          id: msg.messageId,
          conversationId: groupId,
          groupId,
          senderId: msg.senderId,
          text: decryptedText,
          messageType: msg.messageType,
          fileId: msg.fileId,
          mimeType,
          sentAt: msg.sentAt,
          expiresAt: msg.expiresAt,
        });
      }

      setMessages(groupId, decrypted);
    } finally {
      setLoading(false);
    }
  }

  return { messages, loading, reload: loadMessages };
}
