import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  TextInput,
  Pressable,
  Text,
  StyleSheet,
  Modal,
  FlatList,
  Alert,
  Animated,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import { TTL_PRESETS, TTLPreset } from '../types/message';
import { encryptFile, serializeFileKeyMessage } from '../crypto/fileCrypto';
import { uploadEncryptedFile } from '../api/files';
import { useAudioRecorder } from '../hooks/useAudioRecorder';

interface Props {
  onSendText: (text: string, expiresAt: number | null) => void;
  onSendFile: (fileKeyMessageText: string, fileId: string, expiresAt: number | null) => void;
  disabled?: boolean;
}

export function MessageInput({ onSendText, onSendFile, disabled }: Props) {
  const [text, setText] = useState('');
  const [ttl, setTtl] = useState<TTLPreset>(null);
  const [showTtlPicker, setShowTtlPicker] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { state: recordingState, durationMs, startRecording, stopAndSend } = useAudioRecorder();

  const isRecording = recordingState === 'recording';
  const isUploading = recordingState === 'uploading' || uploading;
  const canSend = text.trim().length > 0 && !disabled && !isUploading && !isRecording;

  const sendScale = useRef(new Animated.Value(0.8)).current;
  const recordPulse = useRef(new Animated.Value(1)).current;
  const pulseAnim = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    Animated.spring(sendScale, {
      toValue: canSend ? 1 : 0.8,
      useNativeDriver: true,
      tension: 280,
      friction: 15,
    }).start();
  }, [canSend]);

  useEffect(() => {
    if (isRecording) {
      pulseAnim.current = Animated.loop(
        Animated.sequence([
          Animated.timing(recordPulse, { toValue: 0.3, duration: 600, useNativeDriver: true }),
          Animated.timing(recordPulse, { toValue: 1, duration: 600, useNativeDriver: true }),
        ])
      );
      pulseAnim.current.start();
    } else {
      if (pulseAnim.current) pulseAnim.current.stop();
      Animated.timing(recordPulse, { toValue: 1, duration: 150, useNativeDriver: true }).start();
    }
  }, [isRecording]);

  function handleSend() {
    const trimmed = text.trim();
    if (!trimmed) return;
    const expiresAt = ttl ? Date.now() + ttl : null;
    onSendText(trimmed, expiresAt);
    setText('');
  }

  async function handlePickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ImagePicker.MediaTypeOptions.All, quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    await handleFileUpload(result.assets[0].uri, result.assets[0].mimeType ?? 'image/jpeg');
  }

  async function handlePickDocument() {
    const result = await DocumentPicker.getDocumentAsync({ copyToCacheDirectory: true });
    if (result.canceled || !result.assets[0]) return;
    await handleFileUpload(result.assets[0].uri, result.assets[0].mimeType ?? 'application/octet-stream', result.assets[0].name);
  }

  async function handleFileUpload(uri: string, mimeType: string, name = 'file') {
    setUploading(true);
    try {
      const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
      const fileBytes = base64ToUint8Array(base64);
      const { encryptedBytes, fileKey } = encryptFile(fileBytes);
      const expiresAt = ttl ? Date.now() + ttl : null;
      const { fileId } = await uploadEncryptedFile(encryptedBytes, name, mimeType, expiresAt);
      const fileKeyMsg = serializeFileKeyMessage({ fileId, fileKey, mimeType, originalName: name });
      onSendFile(fileKeyMsg, fileId, expiresAt);
    } catch {
      Alert.alert('Erreur', "Impossible d'envoyer le fichier.");
    } finally {
      setUploading(false);
    }
  }

  async function handleMicPressIn() {
    if (isRecording || isUploading || disabled) return;
    await startRecording();
  }

  async function handleMicPressOut() {
    if (!isRecording) return;
    await stopAndSend(onSendFile, handleFileUpload);
  }

  return (
    <View>
      {isRecording && (
        <View style={styles.recordingBar}>
          <Animated.View style={[styles.recordingPulse, { opacity: recordPulse }]} />
          <Text style={styles.recordingTime}>{formatMs(durationMs)}</Text>
          <Text style={styles.recordingHint}>Relâchez pour envoyer</Text>
        </View>
      )}

      <View style={styles.bar}>
        <BlurView tint="systemChromeMaterialDark" intensity={100} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={styles.barTopLine} />

        <View style={styles.row}>
          <Pressable
            style={[styles.iconBtn, ttl !== null && styles.iconBtnTtlActive]}
            onPress={() => setShowTtlPicker(true)}
            disabled={isRecording}
          >
            <Ionicons
              name={ttl !== null ? 'flame' : 'timer-outline'}
              size={20}
              color={ttl !== null ? '#FF9F0A' : 'rgba(245,245,247,0.40)'}
            />
          </Pressable>

          <Pressable style={styles.iconBtn} onPress={handlePickImage} disabled={isUploading || isRecording}>
            <Ionicons name="image-outline" size={20} color="rgba(245,245,247,0.40)" />
          </Pressable>

          <Pressable style={styles.iconBtn} onPress={handlePickDocument} disabled={isUploading || isRecording}>
            <Ionicons name="attach-outline" size={21} color="rgba(245,245,247,0.40)" />
          </Pressable>

          <TextInput
            style={styles.input}
            value={text}
            onChangeText={setText}
            placeholder={isUploading ? 'Envoi...' : isRecording ? 'Enregistrement…' : 'Message'}
            placeholderTextColor="rgba(245,245,247,0.25)"
            multiline
            maxLength={4000}
            onSubmitEditing={handleSend}
            editable={!disabled && !isUploading && !isRecording}
          />

          <Pressable
            style={[styles.iconBtn, isRecording && styles.iconBtnRecording]}
            onPressIn={handleMicPressIn}
            onPressOut={handleMicPressOut}
            disabled={isUploading || disabled}
          >
            <Ionicons
              name={isRecording ? 'mic' : 'mic-outline'}
              size={20}
              color={isRecording ? '#FF453A' : 'rgba(245,245,247,0.40)'}
            />
          </Pressable>

          <Animated.View style={{ transform: [{ scale: sendScale }] }}>
            <Pressable style={styles.sendWrap} onPress={handleSend} disabled={!canSend}>
              {canSend ? (
                <LinearGradient
                  colors={['#0A84FF', '#5E5CE6']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.sendFill}
                >
                  <Ionicons name="arrow-up" size={17} color="#fff" />
                </LinearGradient>
              ) : (
                <View style={[styles.sendFill, styles.sendInactive]}>
                  <Ionicons name="arrow-up" size={17} color="rgba(245,245,247,0.22)" />
                </View>
              )}
            </Pressable>
          </Animated.View>
        </View>
      </View>

      {/* TTL sheet */}
      <Modal visible={showTtlPicker} transparent animationType="slide">
        <Pressable style={styles.overlay} onPress={() => setShowTtlPicker(false)} />
        <View style={styles.sheet}>
          <BlurView tint="systemMaterialDark" intensity={95} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={styles.sheetTopLine} />
          <View style={styles.sheetHandle} />
          <Text style={styles.sheetTitle}>Message éphémère</Text>
          <Text style={styles.sheetSubtitle}>Le message sera supprimé après la durée choisie</Text>
          <FlatList
            data={TTL_PRESETS}
            keyExtractor={(item) => String(item.value)}
            renderItem={({ item }) => (
              <Pressable
                style={[styles.ttlItem, ttl === item.value && styles.ttlItemActive]}
                onPress={() => { setTtl(item.value); setShowTtlPicker(false); }}
              >
                <Text style={[styles.ttlLabel, ttl === item.value && styles.ttlLabelActive]}>
                  {item.value !== null ? `🔥  ${item.label}` : `♾  ${item.label}`}
                </Text>
                {ttl === item.value && <Ionicons name="checkmark-circle" size={18} color="#0A84FF" />}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </View>
  );
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  recordingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 10,
    gap: 10,
    backgroundColor: 'rgba(255,69,58,0.10)',
    borderTopWidth: 0.5,
    borderTopColor: 'rgba(255,69,58,0.25)',
  },
  recordingPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FF453A',
  },
  recordingTime: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 15,
    color: '#FF453A',
    fontVariant: ['tabular-nums'],
  },
  recordingHint: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: 'rgba(245,245,247,0.35)',
    textAlign: 'right',
  },

  bar: { overflow: 'hidden' },
  barTopLine: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.10)',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: 8,
    paddingVertical: 10,
    gap: 2,
  },

  iconBtn: {
    width: 36,
    height: 36,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
  },
  iconBtnTtlActive: { backgroundColor: 'rgba(255,159,10,0.14)' },
  iconBtnRecording: { backgroundColor: 'rgba(255,69,58,0.15)' },

  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#F5F5F7',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 20,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: 14,
    paddingVertical: 9,
    paddingTop: 9,
    maxHeight: 110,
    marginHorizontal: 4,
  },

  sendWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
    shadowColor: '#0A84FF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.30,
    shadowRadius: 6,
  },
  sendFill: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  sendInactive: { backgroundColor: 'rgba(255,255,255,0.08)' },

  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.40)' },
  sheet: {
    borderTopLeftRadius: 26,
    borderTopRightRadius: 26,
    padding: 20,
    paddingBottom: 44,
    overflow: 'hidden',
  },
  sheetTopLine: {
    position: 'absolute',
    top: 0, left: 0, right: 0,
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.18)',
    zIndex: 10,
  },
  sheetHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.20)',
    alignSelf: 'center',
    marginBottom: 20,
  },
  sheetTitle: {
    fontFamily: 'Inter_700Bold',
    fontSize: 18,
    color: '#F5F5F7',
    textAlign: 'center',
    marginBottom: 4,
  },
  sheetSubtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: 'rgba(245,245,247,0.38)',
    textAlign: 'center',
    marginBottom: 18,
  },
  ttlItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 15,
    borderRadius: 14,
    marginVertical: 2,
  },
  ttlItemActive: {
    backgroundColor: 'rgba(10,132,255,0.14)',
    borderWidth: 0.5,
    borderColor: 'rgba(10,132,255,0.35)',
  },
  ttlLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 16,
    color: 'rgba(245,245,247,0.80)',
  },
  ttlLabelActive: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0A84FF',
  },
});
