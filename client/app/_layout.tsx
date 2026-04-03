// Must be imported first to polyfill crypto.getRandomValues for tweetnacl
import 'react-native-get-random-values';
import { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Stack, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { BlurView } from 'expo-blur';
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
} from '@expo-google-fonts/inter';
import { useAuthStore } from '../src/store/useAuthStore';
import { IncomingCallModal } from '../src/components/IncomingCallModal';
import { getSocket } from '../src/socket/socketClient';

interface IncomingCall {
  fromUserId: string;
  fromUsername: string;
  offer: RTCSessionDescriptionInit;
}

export default function RootLayout() {
  const loadAuth = useAuthStore((s) => s.loadAuth);
  const router = useRouter();
  const [incomingCall, setIncomingCall] = useState<IncomingCall | null>(null);

  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  useEffect(() => {
    loadAuth();
  }, []);

  useEffect(() => {
    const socket = getSocket();
    socket.on('incoming_call', (payload: { fromUserId: string; fromUsername: string; offer: RTCSessionDescriptionInit }) => {
      setIncomingCall(payload);
    });
    return () => { socket.off('incoming_call'); };
  }, []);

  function handleAccept() {
    if (!incomingCall) return;
    const { fromUserId, fromUsername, offer } = incomingCall;
    setIncomingCall(null);
    router.push({
      pathname: '/call/[userId]',
      params: { userId: fromUserId, username: fromUsername, offer: JSON.stringify(offer) },
    });
  }

  function handleReject() {
    if (!incomingCall) return;
    getSocket().emit('call_reject', { toUserId: incomingCall.fromUserId });
    setIncomingCall(null);
  }

  if (!fontsLoaded) {
    return <View style={styles.splash} />;
  }

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: 'transparent' },
          headerBackground: () => (
            <BlurView tint="systemChromeMaterialDark" intensity={100} style={StyleSheet.absoluteFill} />
          ),
          headerTintColor: '#F5F5F7',
          headerTitleStyle: { fontFamily: 'Inter_600SemiBold', fontSize: 17 },
          contentStyle: { backgroundColor: '#07070F' },
        }}
      >
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="conversation/[id]" options={{ title: '', headerBackTitle: '' }} />
        <Stack.Screen name="conversation/group/[id]" options={{ title: '', headerBackTitle: '' }} />
        <Stack.Screen name="call/[userId]" options={{ title: '', headerShown: false }} />
      </Stack>

      {incomingCall && (
        <IncomingCallModal
          visible
          fromUserId={incomingCall.fromUserId}
          fromUsername={incomingCall.fromUsername}
          offer={incomingCall.offer}
          onAccept={handleAccept}
          onReject={handleReject}
        />
      )}
    </>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: '#07070F' },
});
