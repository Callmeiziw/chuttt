import { useRef, useState, useCallback } from 'react';
import {
  RTCPeerConnection,
  RTCSessionDescription,
  RTCIceCandidate,
  mediaDevices,
  MediaStream,
} from 'react-native-webrtc';
import { getSocket } from '../socket/socketClient';

type CallState = 'idle' | 'calling' | 'ringing' | 'connected' | 'ended';

const ICE_SERVERS = [{ urls: 'stun:stun.l.google.com:19302' }];

export function useWebRTC() {
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const [callState, setCallState] = useState<CallState>('idle');
  const [remoteUserId, setRemoteUserId] = useState<string | null>(null);

  function createPeerConnection(toUserId: string) {
    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    pcRef.current = pc;

    pc.addEventListener('icecandidate', (event: any) => {
      if (event.candidate) {
        getSocket().emit('call_ice_candidate', {
          toUserId,
          candidate: event.candidate,
        });
      }
    });

    pc.addEventListener('connectionstatechange', () => {
      if (pc.connectionState === 'connected') {
        setCallState('connected');
      } else if (
        pc.connectionState === 'disconnected' ||
        pc.connectionState === 'failed' ||
        pc.connectionState === 'closed'
      ) {
        setCallState('ended');
      }
    });

    return pc;
  }

  async function getAudioStream(): Promise<MediaStream> {
    const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
    localStreamRef.current = stream;
    return stream;
  }

  const startCall = useCallback(async (toUserId: string) => {
    setRemoteUserId(toUserId);
    setCallState('calling');

    const pc = createPeerConnection(toUserId);
    const stream = await getAudioStream();

    stream.getTracks().forEach((track: any) => {
      pc.addTrack(track, stream);
    });

    const offer = await pc.createOffer({ offerToReceiveAudio: true } as any);
    await pc.setLocalDescription(offer);

    getSocket().emit('call_offer', { toUserId, offer });
  }, []);

  const acceptCall = useCallback(async (fromUserId: string, offer: RTCSessionDescriptionInit) => {
    setRemoteUserId(fromUserId);
    setCallState('ringing');

    const pc = createPeerConnection(fromUserId);
    const stream = await getAudioStream();

    stream.getTracks().forEach((track: any) => {
      pc.addTrack(track, stream);
    });

    await pc.setRemoteDescription(new RTCSessionDescription(offer));
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    getSocket().emit('call_answer', { toUserId: fromUserId, answer });
    setCallState('connected');
  }, []);

  const handleAnswer = useCallback(async (answer: RTCSessionDescriptionInit) => {
    await pcRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
    setCallState('connected');
  }, []);

  const handleIceCandidate = useCallback(async (candidate: RTCIceCandidateInit) => {
    await pcRef.current?.addIceCandidate(new RTCIceCandidate(candidate));
  }, []);

  const endCall = useCallback(() => {
    if (remoteUserId) {
      getSocket().emit('call_end', { toUserId: remoteUserId });
    }
    localStreamRef.current?.getTracks().forEach((t: any) => t.stop());
    pcRef.current?.close();
    pcRef.current = null;
    localStreamRef.current = null;
    setCallState('ended');
    setRemoteUserId(null);
  }, [remoteUserId]);

  const rejectCall = useCallback((fromUserId: string) => {
    getSocket().emit('call_reject', { toUserId: fromUserId });
    setCallState('idle');
    setRemoteUserId(null);
  }, []);

  return {
    callState,
    remoteUserId,
    startCall,
    acceptCall,
    handleAnswer,
    handleIceCandidate,
    endCall,
    rejectCall,
  };
}
