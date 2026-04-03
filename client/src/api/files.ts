import axios from 'axios';
import * as FileSystem from 'expo-file-system';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_URL } from '../config';

export async function uploadEncryptedFile(
  encryptedBytes: Uint8Array,
  originalName: string,
  mimeType: string,
  expiresAt?: number | null
): Promise<{ fileId: string }> {
  const token = await AsyncStorage.getItem('auth_token');

  // Write encrypted bytes to a temp file
  const tempPath = FileSystem.cacheDirectory + `upload_${Date.now()}`;
  await FileSystem.writeAsStringAsync(
    tempPath,
    uint8ArrayToBase64(encryptedBytes),
    { encoding: FileSystem.EncodingType.Base64 }
  );

  const formData = new FormData();
  formData.append('file', {
    uri: tempPath,
    name: 'encrypted_file',
    type: 'application/octet-stream',
  } as unknown as Blob);
  formData.append('originalName', originalName);
  formData.append('mimeType', mimeType);
  if (expiresAt) formData.append('expiresAt', String(expiresAt));

  const res = await axios.post(`${API_URL}/api/files/upload`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
      Authorization: `Bearer ${token}`,
    },
  });

  // Cleanup temp file
  await FileSystem.deleteAsync(tempPath, { idempotent: true });

  return res.data;
}

export async function downloadEncryptedFile(fileId: string): Promise<Uint8Array> {
  const token = await AsyncStorage.getItem('auth_token');
  const res = await axios.get(`${API_URL}/api/files/${fileId}`, {
    headers: { Authorization: `Bearer ${token}` },
    responseType: 'arraybuffer',
  });

  return new Uint8Array(res.data);
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const len = bytes.byteLength;
  for (let i = 0; i < len; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}
