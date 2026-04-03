import { Socket, Server } from 'socket.io';
import { userRoom } from '../rooms';
import {
  CallOfferPayload,
  CallAnswerPayload,
  CallIceCandidatePayload,
  CallEndPayload,
} from '../../types/socket';

export function registerCallHandlers(socket: Socket, io: Server): void {
  const fromUserId = socket.data.userId as string;

  socket.on('call_offer', (payload: CallOfferPayload) => {
    const { toUserId, offer } = payload;
    io.to(userRoom(toUserId)).emit('incoming_call', {
      fromUserId,
      offer,
    });
  });

  socket.on('call_answer', (payload: CallAnswerPayload) => {
    const { toUserId, answer } = payload;
    io.to(userRoom(toUserId)).emit('call_answered', { answer });
  });

  socket.on('call_ice_candidate', (payload: CallIceCandidatePayload) => {
    const { toUserId, candidate } = payload;
    io.to(userRoom(toUserId)).emit('call_ice_candidate', { candidate });
  });

  socket.on('call_end', (payload: CallEndPayload) => {
    const { toUserId } = payload;
    io.to(userRoom(toUserId)).emit('call_ended', { fromUserId });
  });

  socket.on('call_reject', (payload: CallEndPayload) => {
    const { toUserId } = payload;
    io.to(userRoom(toUserId)).emit('call_rejected', { fromUserId });
  });
}
