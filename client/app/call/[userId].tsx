import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { useWebRTC } from '../../src/hooks/useWebRTC';
import { getSocket } from '../../src/socket/socketClient';

export default function CallScreen() {
  const { userId, username, autoCall, offer: offerParam } = useLocalSearchParams<{
    userId: string;
    username: string;
    autoCall?: string;
    offer?: string;
  }>();
  const router = useRouter();
  const { callState, startCall, acceptCall, handleAnswer, handleIceCandidate, endCall } = useWebRTC();
  const [durationS, setDurationS] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const socket = getSocket();

    // Incoming answer (we called, they answered)
    socket.on('call_answered', async ({ answer }: { answer: RTCSessionDescriptionInit }) => {
      await handleAnswer(answer);
    });

    // Incoming ICE candidates
    socket.on('call_ice_candidate', async ({ candidate }: { candidate: RTCIceCandidateInit }) => {
      await handleIceCandidate(candidate);
    });

    // Remote hung up
    socket.on('call_ended', () => {
      cleanupAndGoBack();
    });
    socket.on('call_rejected', () => {
      cleanupAndGoBack();
    });

    if (offerParam) {
      // Accepted incoming call — answer with the offer
      const offer = JSON.parse(offerParam) as RTCSessionDescriptionInit;
      acceptCall(userId, offer);
    } else if (autoCall === '1') {
      // Outgoing call
      startCall(userId);
    }

    return () => {
      socket.off('call_answered');
      socket.off('call_ice_candidate');
      socket.off('call_ended');
      socket.off('call_rejected');
    };
  }, []);

  // Start duration timer when connected
  useEffect(() => {
    if (callState === 'connected') {
      timerRef.current = setInterval(() => setDurationS((s) => s + 1), 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [callState]);

  // Navigate back when call ends
  useEffect(() => {
    if (callState === 'ended') {
      router.back();
    }
  }, [callState]);

  function cleanupAndGoBack() {
    endCall();
  }

  function handleHangUp() {
    endCall();
    router.back();
  }

  function formatDuration(s: number): string {
    const m = Math.floor(s / 60);
    return `${m}:${String(s % 60).padStart(2, '0')}`;
  }

  function statusLabel(): string {
    switch (callState) {
      case 'calling': return 'Appel en cours…';
      case 'ringing': return 'Connexion…';
      case 'connected': return formatDuration(durationS);
      default: return '';
    }
  }

  return (
    <View style={styles.container}>
      {/* Avatar */}
      <View style={styles.avatarCircle}>
        <Text style={styles.avatarText}>{username?.[0]?.toUpperCase() ?? '?'}</Text>
      </View>

      <Text style={styles.name}>{username}</Text>
      <Text style={styles.status}>{statusLabel()}</Text>

      {callState !== 'connected' && (
        <ActivityIndicator color="rgba(255,255,255,0.40)" style={{ marginTop: 16 }} />
      )}

      {/* Hang up button */}
      <Pressable style={styles.hangupWrapper} onPress={handleHangUp}>
        <LinearGradient
          colors={['#FF3B30', '#C0392B']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.hangupBtn}
        >
          <Text style={styles.hangupIcon}>📵</Text>
        </LinearGradient>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#060610',
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 80,
  },
  avatarCircle: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(0,122,255,0.20)',
    borderWidth: 3,
    borderColor: 'rgba(0,122,255,0.50)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarText: {
    fontSize: 40,
    color: '#007AFF',
    fontWeight: '700',
  },
  name: {
    color: '#fff',
    fontSize: 26,
    fontWeight: '700',
    marginBottom: 10,
  },
  status: {
    color: 'rgba(255,255,255,0.50)',
    fontSize: 16,
    marginBottom: 12,
    fontVariant: ['tabular-nums'],
  },
  hangupWrapper: {
    position: 'absolute',
    bottom: 60,
    width: 68,
    height: 68,
    borderRadius: 34,
    overflow: 'hidden',
    shadowColor: '#FF3B30',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  hangupBtn: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hangupIcon: {
    fontSize: 28,
  },
});
