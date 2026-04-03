import { create } from 'zustand';

interface KeyStore {
  publicKeys: Record<string, string>;
  groupKeys: Record<string, { key: Uint8Array; version: number }>;
  // conversationId → other participant's public key
  conversationPartnerKeys: Record<string, string>;

  cachePublicKey: (userId: string, publicKey: string) => void;
  getPublicKey: (userId: string) => string | undefined;

  cacheGroupKey: (groupId: string, key: Uint8Array, version: number) => void;
  getGroupKey: (groupId: string) => { key: Uint8Array; version: number } | undefined;

  cacheConversationPartnerKey: (conversationId: string, publicKey: string) => void;
  getConversationPartnerKey: (conversationId: string) => string | undefined;
}

export const useKeyStore = create<KeyStore>((set, get) => ({
  publicKeys: {},
  groupKeys: {},
  conversationPartnerKeys: {},

  cachePublicKey: (userId, publicKey) =>
    set((state) => ({ publicKeys: { ...state.publicKeys, [userId]: publicKey } })),

  getPublicKey: (userId) => get().publicKeys[userId],

  cacheGroupKey: (groupId, key, version) =>
    set((state) => ({
      groupKeys: { ...state.groupKeys, [groupId]: { key, version } },
    })),

  getGroupKey: (groupId) => get().groupKeys[groupId],

  cacheConversationPartnerKey: (conversationId, publicKey) =>
    set((state) => ({
      conversationPartnerKeys: { ...state.conversationPartnerKeys, [conversationId]: publicKey },
    })),

  getConversationPartnerKey: (conversationId) => get().conversationPartnerKeys[conversationId],
}));
