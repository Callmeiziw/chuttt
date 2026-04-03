import { useEffect, useState } from 'react';
import { useConversationStore } from '../store/useConversationStore';
import { useKeyStore } from '../store/useKeyStore';
import { useAuthStore } from '../store/useAuthStore';
import { getMessagesApi } from '../api/conversations';
import { getUserKey } from '../api/contacts';
import { loadKeyPair } from '../crypto/keyManager';
import { decryptMessage } from '../crypto/messageCrypto';
import { parseFileKeyMessage } from '../crypto/fileCrypto';
import { DecryptedMessage } from '../types/message';

export function useMessages(conversationId: string, otherUserPublicKey: string) {
  const [loading, setLoading] = useState(false);
  const { setMessages } = useConversationStore();
  const messages = useConversationStore((s) => s.messages[conversationId] ?? []);
  const { cachePublicKey, getPublicKey } = useKeyStore();
  const myUserId = useAuthStore((s) => s.userId)!;

  useEffect(() => {
    loadMessages();
  }, [conversationId]);

  async function loadMessages() {
    setLoading(true);
    try {
      const keyPair = await loadKeyPair();
      if (!keyPair) return;

      const encrypted = await getMessagesApi(conversationId);
      const decrypted: DecryptedMessage[] = [];

      for (const msg of encrypted) {
        let senderKey: string;

        if (msg.senderId === myUserId) {
          senderKey = otherUserPublicKey;
        } else {
          senderKey = getPublicKey(msg.senderId) ?? otherUserPublicKey;
        }

        const text = decryptMessage(msg.ciphertext, senderKey, keyPair.secretKey);
        const decryptedText = text ?? '[Message chiffré illisible]';

        let mimeType: string | undefined;
        if (msg.messageType === 'file' && decryptedText) {
          mimeType = parseFileKeyMessage(decryptedText)?.mimeType;
        }

        decrypted.push({
          id: msg.messageId,
          conversationId,
          senderId: msg.senderId,
          text: decryptedText,
          messageType: msg.messageType,
          fileId: msg.fileId,
          mimeType,
          sentAt: msg.sentAt,
          expiresAt: msg.expiresAt,
        });
      }

      setMessages(conversationId, decrypted);
    } finally {
      setLoading(false);
    }
  }

  return { messages, loading, reload: loadMessages };
}
