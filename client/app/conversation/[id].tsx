import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  Pressable,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useHeaderHeight } from '@react-navigation/elements';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '../../src/store/useAuthStore';
import { useKeyStore } from '../../src/store/useKeyStore';
import { useMessages } from '../../src/hooks/useMessages';
import { useConversationStore } from '../../src/store/useConversationStore';
import { MessageBubble } from '../../src/components/MessageBubble';
import { MessageInput } from '../../src/components/MessageInput';
import { KeyFingerprintModal } from '../../src/components/KeyFingerprintModal';
import { ImageViewerModal } from '../../src/components/ImageViewerModal';
import { getSocket } from '../../src/socket/socketClient';
import { loadKeyPair } from '../../src/crypto/keyManager';
import { encryptMessage, decryptMessage } from '../../src/crypto/messageCrypto';
import { downloadEncryptedFile } from '../../src/api/files';
import { decryptFile, parseFileKeyMessage } from '../../src/crypto/fileCrypto';
import * as FileSystem from 'expo-file-system';

export default function ConversationScreen() {
  const headerHeight = useHeaderHeight();
  const { id, otherUsername, otherPublicKey, otherUserId } = useLocalSearchParams<{
    id: string;
    otherUsername: string;
    otherPublicKey: string;
    otherUserId: string;
  }>();

  const navigation = useNavigation();
  const router = useRouter();
  const myUserId = useAuthStore((s) => s.userId)!;
  const myPublicKey = useAuthStore((s) => s.publicKey)!;
  const cachePublicKey = useKeyStore((s) => s.cachePublicKey);
  const cacheConversationPartnerKey = useKeyStore((s) => s.cacheConversationPartnerKey);
  const addMessage = useConversationStore((s) => s.addMessage);
  const updateMessage = useConversationStore((s) => s.updateMessage);
  const { messages, loading } = useMessages(id, otherPublicKey);
  const flatListRef = useRef<FlatList>(null);
  const [showFingerprint, setShowFingerprint] = useState(false);
  const [imageViewerUri, setImageViewerUri] = useState<string | null>(null);

  useEffect(() => {
    cachePublicKey(otherUserId, otherPublicKey);
    cacheConversationPartnerKey(id, otherPublicKey);
    navigation.setOptions({
      title: otherUsername,
      headerRight: () => (
        <View style={styles.headerButtons}>
          <Pressable
            onPress={() =>
              router.push({
                pathname: '/call/[userId]',
                params: { userId: otherUserId, username: otherUsername, autoCall: '1' },
              })
            }
            style={styles.headerBtn}
          >
            <Ionicons name="call-outline" size={22} color="#fff" />
          </Pressable>
          <Pressable onPress={() => setShowFingerprint(true)} style={styles.headerBtn}>
            <Ionicons name="shield-checkmark-outline" size={22} color="#fff" />
          </Pressable>
        </View>
      ),
    });
  }, [otherUsername]);

  useEffect(() => {
    const socket = getSocket();

    const handleNewMessage = async (payload: any) => {
      if (payload.conversationId !== id) return;

      const keyPair = await loadKeyPair();
      if (!keyPair) return;

      const text = decryptMessage(payload.ciphertext, otherPublicKey, keyPair.secretKey);
      const decryptedText = text ?? '[Message chiffré illisible]';

      let mimeType: string | undefined;
      if (payload.messageType === 'file' && decryptedText) {
        mimeType = parseFileKeyMessage(decryptedText)?.mimeType;
      }

      addMessage(id, {
        id: payload.messageId,
        conversationId: id,
        senderId: payload.senderId,
        text: decryptedText,
        messageType: payload.messageType,
        fileId: payload.fileId,
        mimeType,
        sentAt: payload.sentAt,
        expiresAt: payload.expiresAt,
      });
    };

    socket.on('new_message', handleNewMessage);
    return () => {
      socket.off('new_message', handleNewMessage);
    };
  }, [id, otherPublicKey]);

  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => flatListRef.current?.scrollToEnd({ animated: false }), 100);
    }
  }, [messages.length]);

  async function handleSendText(text: string, expiresAt: number | null) {
    const keyPair = await loadKeyPair();
    if (!keyPair) return;

    const ciphertext = encryptMessage(text, otherPublicKey, keyPair.secretKey);
    const socket = getSocket();
    socket.emit('send_message', {
      conversationId: id,
      ciphertext,
      messageType: 'text',
      expiresAt,
    });
  }

  async function handleSendFile(fileKeyMsgText: string, fileId: string, expiresAt: number | null) {
    const keyPair = await loadKeyPair();
    if (!keyPair) return;

    const ciphertext = encryptMessage(fileKeyMsgText, otherPublicKey, keyPair.secretKey);
    const socket = getSocket();
    socket.emit('send_message', {
      conversationId: id,
      ciphertext,
      messageType: 'file',
      fileId,
      expiresAt,
    });
  }

  async function handleFileTap(fileId: string) {
    const msg = messages.find((m) => m.fileId === fileId);
    if (!msg) return;

    if (msg.localUri) {
      if (msg.mimeType?.startsWith('image/')) {
        setImageViewerUri(msg.localUri);
      }
      return;
    }

    try {
      const fileKeyMsg = parseFileKeyMessage(msg.text);
      if (!fileKeyMsg) {
        Alert.alert('Erreur', 'Impossible de lire les informations du fichier.');
        return;
      }

      const encryptedBytes = await downloadEncryptedFile(fileId);
      const decryptedBytes = decryptFile(encryptedBytes, fileKeyMsg.fileKey);
      if (!decryptedBytes) {
        Alert.alert('Erreur', 'Impossible de déchiffrer le fichier.');
        return;
      }

      const localPath = `${FileSystem.cacheDirectory}${fileKeyMsg.originalName}`;
      const base64 = uint8ArrayToBase64(decryptedBytes);
      await FileSystem.writeAsStringAsync(localPath, base64, {
        encoding: FileSystem.EncodingType.Base64,
      });

      updateMessage(id, msg.id, { localUri: localPath });

      if (fileKeyMsg.mimeType.startsWith('image/')) {
        setImageViewerUri(localPath);
      } else if (!fileKeyMsg.mimeType.startsWith('audio/')) {
        Alert.alert('Fichier téléchargé', fileKeyMsg.originalName);
      }
    } catch {
      Alert.alert('Erreur', 'Impossible de télécharger le fichier.');
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {loading && (
        <View style={styles.loadingBar}>
          <ActivityIndicator color="#007AFF" size="small" />
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id ?? `${item.senderId}-${item.sentAt}`}
        renderItem={({ item }) => (
          <MessageBubble
            message={item}
            isMine={item.senderId === myUserId}
            onFileTap={handleFileTap}
          />
        )}
        contentContainerStyle={styles.list}
        onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
        keyboardShouldPersistTaps="handled"
      />

      <MessageInput
        onSendText={handleSendText}
        onSendFile={handleSendFile}
      />

      <KeyFingerprintModal
        visible={showFingerprint}
        onClose={() => setShowFingerprint(false)}
        myPublicKey={myPublicKey}
        otherPublicKey={otherPublicKey}
        otherUsername={otherUsername}
      />

      <ImageViewerModal
        visible={imageViewerUri !== null}
        uri={imageViewerUri}
        onClose={() => setImageViewerUri(null)}
      />
    </KeyboardAvoidingView>
  );
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060610' },
  loadingBar: { padding: 8, alignItems: 'center' },
  list: { paddingVertical: 10, paddingHorizontal: 2 },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    marginRight: 4,
  },
  headerBtn: {
    width: 38,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 19,
  },
});
