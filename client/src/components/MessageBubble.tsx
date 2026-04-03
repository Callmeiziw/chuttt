import React, { useRef, useEffect } from 'react';
import { View, Text, StyleSheet, Pressable, Animated } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { DecryptedMessage } from '../types/message';
import { TimerBadge } from './TimerBadge';
import { AudioPlayer } from './AudioPlayer';

interface Props {
  message: DecryptedMessage;
  isMine: boolean;
  onFileTap?: (fileId: string) => void;
}

export function MessageBubble({ message, isMine, onFileTap }: Props) {
  const isFile = message.messageType === 'file';
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(10)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 200, useNativeDriver: true }),
      Animated.spring(translateY, { toValue: 0, useNativeDriver: true, tension: 120, friction: 10 }),
    ]).start();
  }, []);

  function renderFileContent() {
    const mime = message.mimeType ?? '';
    if (mime.startsWith('audio/') && message.localUri) {
      return <AudioPlayer localUri={message.localUri} isMine={isMine} />;
    }
    let label: string;
    if (mime.startsWith('image/')) label = '🖼️  Image — appuyer pour voir';
    else if (mime.startsWith('audio/')) label = '🎤  Message vocal';
    else label = '📎  Fichier — appuyer pour télécharger';
    return (
      <Pressable onPress={() => onFileTap?.(message.fileId!)}>
        <Text style={isMine ? styles.textMine : styles.textTheirs}>{label}</Text>
      </Pressable>
    );
  }

  const content = isFile ? renderFileContent() : (
    <Text style={isMine ? styles.textMine : styles.textTheirs}>{message.text}</Text>
  );

  const timer = message.expiresAt ? (
    <TimerBadge
      messageId={message.id}
      conversationId={message.groupId ? undefined : message.conversationId}
      groupId={message.groupId}
      expiresAt={message.expiresAt}
    />
  ) : null;

  const animStyle = { opacity, transform: [{ translateY }] };

  if (isMine) {
    return (
      <Animated.View style={[styles.row, styles.rowMine, animStyle]}>
        <View style={[styles.bubble, styles.bubbleMine]}>
          <LinearGradient
            colors={['#0A84FF', '#5E5CE6']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.fill}
          >
            {content}
            <View style={styles.meta}>
              <Text style={styles.timeMine}>{formatTime(message.sentAt)}</Text>
              {timer}
            </View>
          </LinearGradient>
        </View>
      </Animated.View>
    );
  }

  return (
    <Animated.View style={[styles.row, styles.rowTheirs, animStyle]}>
      <View style={[styles.bubble, styles.bubbleTheirs]}>
        <BlurView tint="systemThinMaterialDark" intensity={80} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={styles.theirsBorder} />
        <View style={styles.fill}>
          {content}
          <View style={styles.meta}>
            <Text style={styles.timeTheirs}>{formatTime(message.sentAt)}</Text>
            {timer}
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

function formatTime(ms: number): string {
  return new Date(ms).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

const styles = StyleSheet.create({
  row: {
    marginVertical: 2,
    marginHorizontal: 14,
  },
  rowMine: { alignItems: 'flex-end' },
  rowTheirs: { alignItems: 'flex-start' },

  bubble: {
    maxWidth: '78%',
    borderRadius: 20,
    overflow: 'hidden',
  },
  bubbleMine: {
    borderBottomRightRadius: 6,
    shadowColor: '#0A84FF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.30,
    shadowRadius: 10,
  },
  bubbleTheirs: {
    borderBottomLeftRadius: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
  },
  theirsBorder: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.14)',
    borderRadius: 20,
    borderBottomLeftRadius: 6,
  },

  fill: {
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 9,
  },

  textMine: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#FFFFFF',
    lineHeight: 22,
  },
  textTheirs: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: 'rgba(245,245,247,0.95)',
    lineHeight: 22,
  },

  meta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    marginTop: 5,
  },
  timeMine: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: 'rgba(255,255,255,0.55)',
  },
  timeTheirs: {
    fontFamily: 'Inter_400Regular',
    fontSize: 10,
    color: 'rgba(245,245,247,0.35)',
  },
});
