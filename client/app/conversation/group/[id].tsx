import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  FlatList,
  StyleSheet,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useLocalSearchParams, useNavigation } from 'expo-router';
import { useHeaderHeight } from '@react-navigation/elements';
import { useAuthStore } from '../../../src/store/useAuthStore';
import { useKeyStore } from '../../../src/store/useKeyStore';
import { useGroupMessages } from '../../../src/hooks/useGroupMessages';
import { useGroupStore } from '../../../src/store/useGroupStore';
import { MessageBubble } from '../../../src/components/MessageBubble';
import { MessageInput } from '../../../src/components/MessageInput';
import { ImageViewerModal } from '../../../src/components/ImageViewerModal';
import { getSocket } from '../../../src/socket/socketClient';
import { loadKeyPair } from '../../../src/crypto/keyManager';
import { getGroupDetailApi, getMyGroupKeyApi } from '../../../src/api/groups';
import { encryptGroupMessage, decryptGroupKey } from '../../../src/crypto/groupCrypto';
import { downloadEncryptedFile } from '../../../src/api/files';
import { decryptFile, parseFileKeyMessage } from '../../../src/crypto/fileCrypto';
import * as FileSystem from 'expo-file-system';
import { GroupMember } from '../../../src/types/group';

export default function GroupChatScreen() {
  const { id, groupName } = useLocalSearchParams<{ id: string; groupName: string }>();
  const navigation = useNavigation();
  const headerHeight = useHeaderHeight();
  const myUserId = useAuthStore((s) => s.userId)!;
  const { cacheGroupKey, getGroupKey } = useKeyStore();
  const updateMessage = useGroupStore((s) => s.updateMessage);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loadingMembers, setLoadingMembers] = useState(true);
  const flatListRef = useRef<FlatList>(null);
  const [imageViewerUri, setImageViewerUri] = useState<string | null>(null);

  const { messages, loading } = useGroupMessages(id, members);

  useEffect(() => {
    navigation.setOptions({ title: groupName ?? 'Groupe' });
    loadGroupDetails();
  }, [id]);

  async function loadGroupDetails() {
    try {
      const detail = await getGroupDetailApi(id);
      setMembers(detail.members);

      const keyPair = await loadKeyPair();
      if (!keyPair) return;

      const bundle = await getMyGroupKeyApi(id);
      for (const member of detail.members) {
        if (member.role === 'admin') {
          const groupKey = decryptGroupKey(bundle.encryptedGroupKey, member.publicKey, keyPair.secretKey);
          if (groupKey) {
            cacheGroupKey(id, groupKey, bundle.keyVersion);
            break;
          }
        }
      }
    } catch {
    } finally {
      setLoadingMembers(false);
    }
  }

  async function handleSendText(text: string, expiresAt: number | null) {
    const cached = getGroupKey(id);
    if (!cached) {
      Alert.alert('Erreur', 'Clé de groupe non disponible. Rechargez.');
      return;
    }
    const ciphertext = encryptGroupMessage(text, cached.key);
    getSocket().emit('send_group_message', { groupId: id, ciphertext, messageType: 'text', expiresAt });
  }

  async function handleSendFile(fileKeyMsgText: string, fileId: string, expiresAt: number | null) {
    const cached = getGroupKey(id);
    if (!cached) {
      Alert.alert('Erreur', 'Clé de groupe non disponible.');
      return;
    }
    const ciphertext = encryptGroupMessage(fileKeyMsgText, cached.key);
    getSocket().emit('send_group_message', { groupId: id, ciphertext, messageType: 'file', fileId, expiresAt });
  }

  async function handleFileTap(fileId: string) {
    const msg = messages.find((m) => m.fileId === fileId);
    if (!msg) return;

    if (msg.localUri) {
      if (msg.mimeType?.startsWith('image/')) setImageViewerUri(msg.localUri);
      return;
    }

    try {
      const fileKeyMsg = parseFileKeyMessage(msg.text);
      if (!fileKeyMsg) { Alert.alert('Erreur', 'Impossible de lire les infos du fichier.'); return; }

      const encryptedBytes = await downloadEncryptedFile(fileId);
      const decryptedBytes = decryptFile(encryptedBytes, fileKeyMsg.fileKey);
      if (!decryptedBytes) { Alert.alert('Erreur', 'Impossible de déchiffrer le fichier.'); return; }

      const localPath = `${FileSystem.cacheDirectory}${fileKeyMsg.originalName}`;
      await FileSystem.writeAsStringAsync(localPath, uint8ArrayToBase64(decryptedBytes), {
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

  if (loadingMembers) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color="#0A84FF" />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {loading && (
        <View style={styles.loadingBar}>
          <ActivityIndicator color="#0A84FF" size="small" />
        </View>
      )}

      <FlatList
        ref={flatListRef}
        data={messages}
        keyExtractor={(item) => item.id}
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

      <MessageInput onSendText={handleSendText} onSendFile={handleSendFile} />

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
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#07070F' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#07070F' },
  loadingBar: { padding: 8, alignItems: 'center' },
  list: { paddingVertical: 10, paddingHorizontal: 2 },
});
