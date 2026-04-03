import cron from 'node-cron';
import { db } from '../config/database';
import { deleteFileRecord } from './fileService';
import { MessageRow } from '../db/schema';
import { Server } from 'socket.io';

let io: Server | null = null;

export function initTtlService(socketServer: Server) {
  io = socketServer;

  cron.schedule('* * * * *', () => {
    sweepExpiredMessages();
  });

  console.log('TTL service started.');
}

function sweepExpiredMessages() {
  const now = Date.now();

  const expired = db
    .prepare(
      `SELECT * FROM messages
       WHERE expires_at IS NOT NULL AND expires_at <= ?`
    )
    .all(now) as unknown as MessageRow[];

  if (expired.length === 0) return;

  for (const msg of expired) {
    if (io) {
      const room = msg.is_group
        ? `grp:${msg.conversation_id}`
        : `conv:${msg.conversation_id}`;

      io.to(room).emit('message_expired', {
        messageId: msg.id,
        conversationId: msg.is_group ? undefined : msg.conversation_id,
        groupId: msg.is_group ? msg.conversation_id : undefined,
      });
    }

    if (msg.file_id) {
      deleteFileRecord(msg.file_id);
    }
  }

  const ids = expired.map((m) => m.id);
  const placeholders = ids.map(() => '?').join(',');
  db.prepare(`DELETE FROM messages WHERE id IN (${placeholders})`).run(...ids);

  console.log(`TTL sweep: deleted ${expired.length} expired message(s).`);
}
