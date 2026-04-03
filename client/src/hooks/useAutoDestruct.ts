import { useEffect, useState } from 'react';
import { useConversationStore } from '../store/useConversationStore';
import { useGroupStore } from '../store/useGroupStore';

interface UseAutoDestructProps {
  messageId: string;
  conversationId?: string;
  groupId?: string;
  expiresAt?: number | null;
}

/**
 * Handles client-side auto-destruction of messages.
 * Returns remaining milliseconds for displaying a countdown.
 */
export function useAutoDestruct({
  messageId,
  conversationId,
  groupId,
  expiresAt,
}: UseAutoDestructProps) {
  const removeConvMessage = useConversationStore((s) => s.removeMessage);
  const removeGroupMessage = useGroupStore((s) => s.removeMessage);

  const [remainingMs, setRemainingMs] = useState<number | null>(() => {
    if (!expiresAt) return null;
    return Math.max(0, expiresAt - Date.now());
  });

  useEffect(() => {
    if (!expiresAt) return;

    const initial = expiresAt - Date.now();
    if (initial <= 0) {
      // Already expired
      if (conversationId) removeConvMessage(conversationId, messageId);
      else if (groupId) removeGroupMessage(groupId, messageId);
      return;
    }

    // Update countdown every second
    const interval = setInterval(() => {
      const remaining = expiresAt - Date.now();
      setRemainingMs(Math.max(0, remaining));
    }, 1000);

    // Delete when expired
    const timeout = setTimeout(() => {
      if (conversationId) removeConvMessage(conversationId, messageId);
      else if (groupId) removeGroupMessage(groupId, messageId);
    }, initial);

    return () => {
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [expiresAt, messageId, conversationId, groupId]);

  return { remainingMs };
}

/**
 * Format milliseconds to a human-readable countdown string.
 */
export function formatCountdown(ms: number): string {
  if (ms <= 0) return '0s';
  const seconds = Math.floor(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}j`;
}
