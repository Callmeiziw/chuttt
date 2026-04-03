import { Socket, Server } from 'socket.io';
import { userRoom, convRoom, groupRoom } from '../rooms';
import { TypingPayload } from '../../types/socket';

export function registerPresenceHandlers(socket: Socket, io: Server) {
  const userId = socket.data.userId as string;

  // Broadcast online to all rooms
  socket.broadcast.emit('user_online', { userId });

  socket.on('typing_start', (payload: TypingPayload) => {
    const room = payload.groupId
      ? groupRoom(payload.groupId)
      : payload.conversationId
      ? convRoom(payload.conversationId)
      : null;
    if (room) {
      socket.to(room).emit('user_typing', { userId, ...payload });
    }
  });

  socket.on('typing_stop', (payload: TypingPayload) => {
    const room = payload.groupId
      ? groupRoom(payload.groupId)
      : payload.conversationId
      ? convRoom(payload.conversationId)
      : null;
    if (room) {
      socket.to(room).emit('user_stopped_typing', { userId, ...payload });
    }
  });

  socket.on('disconnect', () => {
    io.emit('user_offline', { userId });
  });
}
