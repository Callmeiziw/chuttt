import { create } from 'zustand';
import { Group } from '../types/group';
import { DecryptedMessage } from '../types/message';

interface GroupStore {
  groups: Group[];
  messages: Record<string, DecryptedMessage[]>;

  setGroups: (groups: Group[]) => void;
  addMessage: (groupId: string, msg: DecryptedMessage) => void;
  setMessages: (groupId: string, msgs: DecryptedMessage[]) => void;
  removeMessage: (groupId: string, messageId: string) => void;
  updateMessage: (groupId: string, messageId: string, patch: Partial<DecryptedMessage>) => void;
}

export const useGroupStore = create<GroupStore>((set) => ({
  groups: [],
  messages: {},

  setGroups: (groups) => set({ groups }),

  addMessage: (groupId, msg) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: [...(state.messages[groupId] ?? []), msg],
      },
    })),

  setMessages: (groupId, msgs) =>
    set((state) => ({
      messages: { ...state.messages, [groupId]: msgs },
    })),

  removeMessage: (groupId, messageId) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: (state.messages[groupId] ?? []).filter((m) => m.id !== messageId),
      },
    })),

  updateMessage: (groupId, messageId, patch) =>
    set((state) => ({
      messages: {
        ...state.messages,
        [groupId]: (state.messages[groupId] ?? []).map((m) =>
          m.id === messageId ? { ...m, ...patch } : m
        ),
      },
    })),
}));
