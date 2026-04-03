import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config';

let socket: Socket | null = null;

export function getSocket(): Socket {
  if (!socket) {
    socket = io(SOCKET_URL, {
      autoConnect: false,
      transports: ['polling'],
      extraHeaders: {
        'bypass-tunnel-reminder': 'true',
      },
    });
  }
  return socket;
}

export async function connectSocket(token: string): Promise<void> {
  // Reset socket if disconnected/errored so a fresh instance is created
  if (socket && !socket.connected) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }

  const s = getSocket();
  if (s.connected) return;

  return new Promise((resolve, reject) => {
    s.connect();
    s.once('connect', () => {
      s.emit('authenticate', { token }, (ack: { success?: boolean; error?: string }) => {
        if (ack?.success) {
          resolve();
        } else {
          reject(new Error(ack?.error ?? 'Authentication failed'));
        }
      });
    });
    s.once('connect_error', (err) => reject(err));
  });
}

export function disconnectSocket() {
  socket?.disconnect();
  socket = null;
}
