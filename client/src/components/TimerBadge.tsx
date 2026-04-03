import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useAutoDestruct, formatCountdown } from '../hooks/useAutoDestruct';

interface Props {
  messageId: string;
  conversationId?: string;
  groupId?: string;
  expiresAt: number;
}

export function TimerBadge({ messageId, conversationId, groupId, expiresAt }: Props) {
  const { remainingMs } = useAutoDestruct({ messageId, conversationId, groupId, expiresAt });
  if (remainingMs === null) return null;
  const isUrgent = remainingMs < 30000;

  return (
    <View style={[styles.badge, isUrgent && styles.urgent]}>
      <Text style={[styles.text, isUrgent && styles.urgentText]}>
        🔥 {formatCountdown(remainingMs)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    backgroundColor: 'rgba(255,165,0,0.15)',
    borderRadius: 10,
    paddingHorizontal: 7,
    paddingVertical: 3,
    marginTop: 3,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(255,165,0,0.25)',
  },
  urgent: {
    backgroundColor: 'rgba(255,59,48,0.15)',
    borderColor: 'rgba(255,59,48,0.30)',
  },
  text: {
    fontSize: 10,
    color: '#FF9500',
    fontWeight: '600',
  },
  urgentText: {
    color: '#FF3B30',
  },
});
