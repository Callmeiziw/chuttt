import { Server as HttpServer } from 'http';
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { db } from '../config/database';
import { convRoom, groupRoom, userRoom } from './rooms';
import { registerMessageHandlers } from './handlers/messageHandler';
import { registerPresenceHandlers } from './handlers/presenceHandler';
import { registerCallHandlers } from './handlers/callHandler';

export function createSocketServer(httpServer: HttpServer): Server {
  const io = new Server(httpServer, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
  });

  io.on('connection', (socket) => {
    socket.on('authenticate', (payload: { token: string }, ack?: Function) => {
      try {
        const decoded = jwt.verify(payload.token, env.JWT_SECRET) as { sub: string };
        const userId = decoded.sub;

        const user = db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
        if (!user) {
          socket.disconnect();
          ack?.({ error: 'User not found' });
          return;
        }

        socket.data.userId = userId;
        socket.join(userRoom(userId));

        const conversations = db
          .prepare('SELECT conversation_id FROM conversation_participants WHERE user_id = ?')
          .all(userId) as unknown as { conversation_id: string }[];

        for (const { conversation_id } of conversations) {
          socket.join(convRoom(conversation_id));
        }

        const groups = db
          .prepare('SELECT group_id FROM group_members WHERE user_id = ?')
          .all(userId) as unknown as { group_id: string }[];

        for (const { group_id } of groups) {
          socket.join(groupRoom(group_id));
        }

        registerMessageHandlers(socket, io);
        registerPresenceHandlers(socket, io);
        registerCallHandlers(socket, io);

        ack?.({ success: true, userId });
      } catch {
        socket.disconnect();
        ack?.({ error: 'Authentication failed' });
      }
    });

    const authTimeout = setTimeout(() => {
      if (!socket.data.userId) socket.disconnect();
    }, 5000);

    socket.on('disconnect', () => clearTimeout(authTimeout));
  });

  return io;
}
