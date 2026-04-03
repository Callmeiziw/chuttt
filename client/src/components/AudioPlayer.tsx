import React, { useEffect, useRef, useState } from 'react';
import { View, Pressable, Text, StyleSheet } from 'react-native';
import { Audio } from 'expo-av';

interface Props {
  localUri: string;
  isMine: boolean;
}

export function AudioPlayer({ localUri, isMine }: Props) {
  const soundRef = useRef<Audio.Sound | null>(null);
  const [playing, setPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [duration, setDuration] = useState(0);

  useEffect(() => {
    return () => {
      soundRef.current?.unloadAsync();
    };
  }, []);

  async function togglePlay() {
    if (!soundRef.current) {
      const { sound } = await Audio.Sound.createAsync(
        { uri: localUri },
        { shouldPlay: true },
        (status) => {
          if (!status.isLoaded) return;
          setPosition(status.positionMillis ?? 0);
          setDuration(status.durationMillis ?? 0);
          if (status.didJustFinish) {
            setPlaying(false);
            setPosition(0);
            soundRef.current?.setPositionAsync(0);
          }
        }
      );
      soundRef.current = sound;
      setPlaying(true);
    } else {
      const status = await soundRef.current.getStatusAsync();
      if (!status.isLoaded) return;
      if (status.isPlaying) {
        await soundRef.current.pauseAsync();
        setPlaying(false);
      } else {
        await soundRef.current.playAsync();
        setPlaying(true);
      }
    }
  }

  const progress = duration > 0 ? position / duration : 0;

  return (
    <View style={styles.container}>
      <Pressable style={styles.playBtn} onPress={togglePlay}>
        <Text style={styles.playIcon}>{playing ? '⏸' : '▶'}</Text>
      </Pressable>
      <View style={styles.progressContainer}>
        <View style={styles.progressBg}>
          <View style={[styles.progressFill, { width: `${progress * 100}%` }]} />
        </View>
        <Text style={[styles.time, isMine ? styles.timeMine : styles.timeTheirs]}>
          {formatMs(duration > 0 ? duration - position : 0)}
        </Text>
      </View>
    </View>
  );
}

function formatMs(ms: number): string {
  const s = Math.floor(ms / 1000);
  const m = Math.floor(s / 60);
  return `${m}:${String(s % 60).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
    minWidth: 160,
  },
  playBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.20)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 10,
  },
  playIcon: {
    fontSize: 14,
    color: '#fff',
  },
  progressContainer: {
    flex: 1,
  },
  progressBg: {
    height: 3,
    backgroundColor: 'rgba(255,255,255,0.25)',
    borderRadius: 2,
    overflow: 'hidden',
    marginBottom: 4,
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  time: {
    fontSize: 10,
  },
  timeMine: {
    color: 'rgba(255,255,255,0.65)',
  },
  timeTheirs: {
    color: 'rgba(255,255,255,0.40)',
  },
});
