import React from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  StyleSheet,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';

interface Props {
  visible: boolean;
  fromUserId: string;
  fromUsername: string;
  offer: RTCSessionDescriptionInit;
  onAccept: () => void;
  onReject: () => void;
}

export function IncomingCallModal({ visible, fromUserId, fromUsername, offer, onAccept, onReject }: Props) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onReject}>
      <View style={styles.overlay}>
        <View style={styles.card}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarText}>{fromUsername?.[0]?.toUpperCase() ?? '?'}</Text>
          </View>
          <Text style={styles.name}>{fromUsername}</Text>
          <Text style={styles.subtitle}>Appel audio entrant…</Text>

          <View style={styles.buttons}>
            <Pressable style={styles.rejectBtn} onPress={onReject}>
              <Text style={styles.btnText}>✕ Refuser</Text>
            </Pressable>
            <Pressable style={styles.acceptBtnWrapper} onPress={onAccept}>
              <LinearGradient
                colors={['#34C759', '#30A74C']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={styles.acceptBtn}
              >
                <Text style={styles.btnText}>✓ Accepter</Text>
              </LinearGradient>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    paddingBottom: 40,
  },
  card: {
    backgroundColor: 'rgba(8,8,20,0.97)',
    marginHorizontal: 16,
    borderRadius: 24,
    padding: 28,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: 'rgba(0,122,255,0.25)',
    borderWidth: 2,
    borderColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatarText: {
    color: '#007AFF',
    fontSize: 28,
    fontWeight: '700',
  },
  name: {
    color: '#fff',
    fontSize: 22,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    color: 'rgba(255,255,255,0.50)',
    fontSize: 14,
    marginBottom: 28,
  },
  buttons: {
    flexDirection: 'row',
    gap: 16,
    width: '100%',
  },
  rejectBtn: {
    flex: 1,
    backgroundColor: 'rgba(255,59,48,0.20)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,59,48,0.40)',
    paddingVertical: 14,
    alignItems: 'center',
  },
  acceptBtnWrapper: {
    flex: 1,
    borderRadius: 16,
    overflow: 'hidden',
  },
  acceptBtn: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  btnText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});
