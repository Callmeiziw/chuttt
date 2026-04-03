import { useEffect, useRef } from 'react';
import { getSocket } from '../socket/socketClient';
import { useConversationStore } from '../store/useConversationStore';
import { useGroupStore } from '../store/useGroupStore';
import { useKeyStore } from '../store/useKeyStore';
import { useAuthStore } from '../store/useAuthStore';
import { loadKeyPair } from '../crypto/keyManager';
import { decryptMessage } from '../crypto/messageCrypto';
import { decryptGroupMessage, decryptGroupKey } from '../crypto/groupCrypto';
import { getUserKey } from '../api/contacts';
import { getMyGroupKeyApi } from '../api/groups';
import { DecryptedMessage, EncryptedMessage } from '../types/message';

export function useSocket() {
  const addConvMessage = useConversationStore((s) => s.addMessage);
  const removeConvMessage = useConversationStore((s) => s.removeMessage);
  const addGroupMessage = useGroupStore((s) => s.addMessage);
  const removeGroupMessage = useGroupStore((s) => s.removeMessage);
  const { cachePublicKey, getPublicKey, cacheGroupKey, getGroupKey, getConversationPartnerKey } = useKeyStore();
  const userId = useAuthStore((s) => s.userId);
  const isListening = useRef(false);

  useEffect(() => {
    if (!userId || isListening.current) return;
    isListening.current = true;

    const socket = getSocket();

    // --- 1-to-1 messages ---
    socket.on('new_message', async (payload: EncryptedMessage) => {
      const keyPair = await loadKeyPair();
      if (!keyPair) return;

      const convId = payload.conversationId!;
      const senderId = payload.senderId;

      let decryptionPublicKey: string | undefined;

      if (senderId === userId) {
        // My own message bounced back from server: decrypt using the recipient's public key
        decryptionPublicKey = getConversationPartnerKey(convId);
        if (!decryptionPublicKey) return;
      } else {
        // Message from the other person: decrypt using their public key
        decryptionPublicKey = getPublicKey(senderId);
        if (!decryptionPublicKey) {
          try {
            const user = await getUserKey(senderId);
            decryptionPublicKey = user.publicKey;
            cachePublicKey(senderId, decryptionPublicKey);
          } catch {
            return;
          }
        }
      }

      const text = decryptMessage(payload.ciphertext, decryptionPublicKey, keyPair.secretKey);

      const msg: DecryptedMessage = {
        id: payload.messageId,
        conversationId: convId,
        senderId,
        text: text ?? '[Message chiffré illisible]',
        messageType: payload.messageType,
        fileId: payload.fileId,
        sentAt: payload.sentAt,
        expiresAt: payload.expiresAt,
      };

      addConvMessage(convId, msg);
    });

    // --- Group messages ---
    socket.on('new_group_message', async (payload: EncryptedMessage) => {
      const keyPair = await loadKeyPair();
      if (!keyPair) return;

      const groupId = payload.groupId!;

      let cached = getGroupKey(groupId);
      if (!cached) {
        try {
          const bundle = await getMyGroupKeyApi(groupId);
          // We need the admin's public key to decrypt the group key...
          // For simplicity, we try with sender's public key
          let senderPubKey = getPublicKey(payload.senderId);
          if (!senderPubKey) {
            const user = await getUserKey(payload.senderId);
            senderPubKey = user.publicKey;
            cachePublicKey(payload.senderId, senderPubKey);
          }
          const groupKey = decryptGroupKey(bundle.encryptedGroupKey, senderPubKey, keyPair.secretKey);
          if (groupKey) {
            cacheGroupKey(groupId, groupKey, bundle.keyVersion);
            cached = { key: groupKey, version: bundle.keyVersion };
          }
        } catch {
          return;
        }
      }

      if (!cached) return;

      const text = decryptGroupMessage(payload.ciphertext, cached.key);

      const msg: DecryptedMessage = {
        id: payload.messageId,
        conversationId: groupId,
        groupId,
        senderId: payload.senderId,
        text: text ?? '[Message chiffré illisible]',
        messageType: payload.messageType,
        fileId: payload.fileId,
        sentAt: payload.sentAt,
        expiresAt: payload.expiresAt,
      };

      addGroupMessage(groupId, msg);
    });

    // --- Auto-destruction ---
    socket.on('message_expired', (payload: {
      messageId: string;
      conversationId?: string;
      groupId?: string;
    }) => {
      if (payload.conversationId) {
        removeConvMessage(payload.conversationId, payload.messageId);
      } else if (payload.groupId) {
        removeGroupMessage(payload.groupId, payload.messageId);
      }
    });

    return () => {
      socket.off('new_message');
      socket.off('new_group_message');
      socket.off('message_expired');
      isListening.current = false;
    };
  }, [userId]);
}
