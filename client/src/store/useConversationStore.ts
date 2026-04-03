import { create } from 'zustand';
import { DecryptedMessage } from '../types/message';

interface ConversationState {
  // Map: conversationId → decrypted messages (sorted by sentAt asc)
  messages: Record<string, DecryptedMessage[]>;

  addMessage: (conversationId: string, msg: DecryptedMessage) => void;
  setMessages: (conversationId: string, msgs: DecryptedMessage[]) => void;
  removeMessage: (conversationId: string, messageId: string) => void;
  prependMessages: (conversationId: string, msgs: DecryptedMessage[]) => void;
  updateMessage: (conversationId: string, messageId: string, patch: Partial<DecryptedMessage>) => void;
}

export const useConversationStore = create<ConversationState>((set) => ({
  messages: {},

  addMessage: (conversationId, msg) =>
    set((state) => {
      const existing = state.messages[conversationId] ?? [];
      if (existing.some((m) => m.id === msg.id)) return state;
      return {
        messages: {
          ...state.messages,
          [conversationId]: [...existing, msg],
        },
      };
    }),

  setMessages: (conversationId, msgs) =>
    set((state) => ({
      messages: { ...state.messages, [conversationId]: msgs },
    })),

  removeMessage: (conversationId, messageId) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationId]: (state.messages[conversationId] ?? []).filter(
          (m) => m.id !== messageId
        ),
      },
    })),

  prependMessages: (conversationId, msgs) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationId]: [...msgs, ...(state.messages[conversationId] ?? [])],
      },
    })),

  updateMessage: (conversationId, messageId, patch) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [conversationId]: (state.messages[conversationId] ?? []).map((m) =>
          m.id === messageId ? { ...m, ...patch } : m
        ),
      },
    })),
}));
