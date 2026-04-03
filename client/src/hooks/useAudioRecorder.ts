import { useRef, useState } from 'react';
import { Audio } from 'expo-av';

type RecordingState = 'idle' | 'recording' | 'uploading';

interface UseAudioRecorderResult {
  state: RecordingState;
  durationMs: number;
  startRecording: () => Promise<void>;
  stopAndSend: (
    onSendFile: (fileKeyMsgText: string, fileId: string, expiresAt: number | null) => void,
    handleFileUpload: (uri: string, mimeType: string, name: string) => Promise<void>
  ) => Promise<void>;
}

export function useAudioRecorder(): UseAudioRecorderResult {
  const recordingRef = useRef<Audio.Recording | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [state, setState] = useState<RecordingState>('idle');
  const [durationMs, setDurationMs] = useState(0);

  async function startRecording() {
    try {
      const { granted } = await Audio.requestPermissionsAsync();
      if (!granted) return;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );
      recordingRef.current = recording;
      setState('recording');
      setDurationMs(0);

      timerRef.current = setInterval(() => {
        setDurationMs((d) => d + 100);
      }, 100);
    } catch {
      setState('idle');
    }
  }

  async function stopAndSend(
    _onSendFile: (fileKeyMsgText: string, fileId: string, expiresAt: number | null) => void,
    handleFileUpload: (uri: string, mimeType: string, name: string) => Promise<void>
  ) {
    if (!recordingRef.current) return;

    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      setState('uploading');
      await recordingRef.current.stopAndUnloadAsync();
      const uri = recordingRef.current.getURI();
      recordingRef.current = null;

      if (!uri) {
        setState('idle');
        return;
      }

      await Audio.setAudioModeAsync({ allowsRecordingIOS: false });
      await handleFileUpload(uri, 'audio/m4a', 'voice_message.m4a');
    } finally {
      setState('idle');
      setDurationMs(0);
    }
  }

  return { state, durationMs, startRecording, stopAndSend };
}
