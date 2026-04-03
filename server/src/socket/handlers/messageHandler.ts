import { Socket, Server } from 'socket.io';
import { z } from 'zod';
import { db } from '../../config/database';
import { persistMessage } from '../../services/messageService';
import { isGroupMember } from '../../services/groupService';
import { convRoom, groupRoom } from '../rooms';
import { SendMessagePayload, SendGroupMessagePayload } from '../../types/socket';

const sendMessageSchema = z.object({
  conversationId: z.string().uuid(),
  ciphertext: z.string().min(1).max(65536),
  messageType: z.enum(['text', 'file']),
  fileId: z.string().uuid().optional().nullable(),
  expiresAt: z.number().positive().optional().nullable(),
});

const sendGroupMessageSchema = z.object({
  groupId: z.string().uuid(),
  ciphertext: z.string().min(1).max(65536),
  messageType: z.enum(['text', 'file']),
  fileId: z.string().uuid().optional().nullable(),
  expiresAt: z.number().positive().optional().nullable(),
});

export function registerMessageHandlers(socket: Socket, io: Server) {
  const userId = socket.data.userId as string;

  socket.on('send_message', (payload: SendMessagePayload, ack?: Function) => {
    const result = sendMessageSchema.safeParse(payload);
    if (!result.success) {
      ack?.({ error: result.error.issues[0].message });
      return;
    }

    const { conversationId, ciphertext, messageType, fileId, expiresAt } = result.data;

    const participant = db
      .prepare('SELECT 1 FROM conversation_participants WHERE conversation_id = ? AND user_id = ?')
      .get(conversationId, userId);

    if (!participant) {
      ack?.({ error: 'Not a participant' });
      return;
    }

    const msg = persistMessage({ conversationId, senderId: userId, ciphertext, messageType, fileId, expiresAt, isGroup: false });

    io.to(convRoom(conversationId)).emit('new_message', {
      messageId: msg.id,
      conversationId,
      senderId: userId,
      ciphertext: msg.ciphertext,
      messageType: msg.message_type,
      fileId: msg.file_id,
      sentAt: msg.sent_at,
      expiresAt: msg.expires_at,
    });
    ack?.({ messageId: msg.id, sentAt: msg.sent_at });
  });

  socket.on('send_group_message', (payload: SendGroupMessagePayload, ack?: Function) => {
    const result = sendGroupMessageSchema.safeParse(payload);
    if (!result.success) {
      ack?.({ error: result.error.issues[0].message });
      return;
    }

    const { groupId, ciphertext, messageType, fileId, expiresAt } = result.data;

    if (!isGroupMember(groupId, userId)) {
      ack?.({ error: 'Not a member' });
      return;
    }

    const msg = persistMessage({ conversationId: groupId, senderId: userId, ciphertext, messageType, fileId, expiresAt, isGroup: true });

    io.to(groupRoom(groupId)).emit('new_group_message', {
      messageId: msg.id,
      groupId,
      senderId: userId,
      ciphertext: msg.ciphertext,
      messageType: msg.message_type,
      fileId: msg.file_id,
      sentAt: msg.sent_at,
      expiresAt: msg.expires_at,
    });
    ack?.({ messageId: msg.id, sentAt: msg.sent_at });
  });
}
