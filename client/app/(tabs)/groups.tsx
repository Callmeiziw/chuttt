import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  Modal,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getGroupsApi, createGroupApi } from '../../src/api/groups';
import { searchUsers } from '../../src/api/contacts';
import { Group } from '../../src/types/group';
import { useAuthStore } from '../../src/store/useAuthStore';
import { loadKeyPair } from '../../src/crypto/keyManager';
import { generateGroupKey, encryptGroupKeyForMember } from '../../src/crypto/groupCrypto';
import { GradientBackground } from '../../src/components/GradientBackground';
import { GlassAvatar } from '../../src/components/GlassAvatar';

export default function GroupsScreen() {
  const [groups, setGroups] = useState<Group[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => { loadGroups(); }, []);

  async function loadGroups() {
    try {
      const data = await getGroupsApi();
      setGroups(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function openGroup(group: Group) {
    router.push({
      pathname: '/conversation/group/[id]',
      params: { id: group.id, groupName: group.name },
    });
  }

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.center}><ActivityIndicator color="#007AFF" /></View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <FlatList
        data={groups}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 80 }]}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadGroups(); }}
            tintColor="#007AFF"
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={56} color="rgba(255,255,255,0.18)" />
            <Text style={styles.emptyText}>Aucun groupe</Text>
            <Text style={styles.emptyHint}>Appuyez sur + pour créer un groupe chiffré</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            onPress={() => openGroup(item)}
          >
            <GlassAvatar letter={item.name[0]} size={50} colors={['#FF9F0A', '#FF6B00']} />
            <View style={styles.info}>
              <Text style={styles.name}>{item.name}</Text>
              <View style={styles.subRow}>
                <Ionicons name="lock-closed" size={10} color="rgba(255,255,255,0.28)" />
                <Text style={styles.sub}>Chiffrement de groupe</Text>
              </View>
            </View>
            <Ionicons name="chevron-forward" size={14} color="rgba(255,255,255,0.18)" />
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
      />

      {/* FAB */}
      <Pressable
        style={[styles.fab, { bottom: insets.bottom + 90 }]}
        onPress={() => setShowCreate(true)}
      >
        <LinearGradient
          colors={['#007AFF', '#5856D6']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.fabFill}
        >
          <Ionicons name="add" size={28} color="#fff" />
        </LinearGradient>
      </Pressable>

      <CreateGroupModal
        visible={showCreate}
        onClose={() => setShowCreate(false)}
        onCreated={() => { setShowCreate(false); loadGroups(); }}
      />
    </GradientBackground>
  );
}

function CreateGroupModal({
  visible, onClose, onCreated,
}: { visible: boolean; onClose: () => void; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [memberQuery, setMemberQuery] = useState('');
  const [searchResults, setSearchResults] = useState<{ userId: string; username: string; publicKey: string }[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<{ userId: string; username: string; publicKey: string }[]>([]);
  const [creating, setCreating] = useState(false);
  const myUserId = useAuthStore((s) => s.userId)!;
  const myPublicKey = useAuthStore((s) => s.publicKey)!;

  async function handleSearch() {
    if (memberQuery.trim().length < 2) return;
    try {
      const users = await searchUsers(memberQuery.trim());
      setSearchResults(users.filter((u) => u.userId !== myUserId));
    } catch {}
  }

  function toggleMember(user: { userId: string; username: string; publicKey: string }) {
    setSelectedMembers((prev) => {
      const exists = prev.find((m) => m.userId === user.userId);
      if (exists) return prev.filter((m) => m.userId !== user.userId);
      return [...prev, user];
    });
  }

  async function handleCreate() {
    if (!name.trim()) { Alert.alert('Erreur', 'Veuillez saisir un nom de groupe.'); return; }
    if (selectedMembers.length === 0) { Alert.alert('Erreur', 'Ajoutez au moins un membre.'); return; }
    setCreating(true);
    try {
      const keyPair = await loadKeyPair();
      if (!keyPair) throw new Error('No keypair');
      const groupKey = generateGroupKey();
      const allMembers = [{ userId: myUserId, publicKey: myPublicKey }, ...selectedMembers];
      const keyBundles: Record<string, string> = {};
      for (const member of allMembers) {
        keyBundles[member.userId] = encryptGroupKeyForMember(groupKey, member.publicKey, keyPair.secretKey);
      }
      await createGroupApi(name.trim(), selectedMembers.map((m) => m.userId), keyBundles);
      setName('');
      setSelectedMembers([]);
      onCreated();
    } catch {
      Alert.alert('Erreur', 'Impossible de créer le groupe.');
    } finally {
      setCreating(false);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={modal.container}>
        <View style={modal.header}>
          <Pressable onPress={onClose} style={modal.headerBtn}>
            <Text style={modal.cancel}>Annuler</Text>
          </Pressable>
          <Text style={modal.title}>Nouveau groupe</Text>
          <Pressable onPress={handleCreate} disabled={creating} style={modal.headerBtn}>
            {creating
              ? <ActivityIndicator color="#007AFF" size="small" />
              : <Text style={modal.create}>Créer</Text>
            }
          </Pressable>
        </View>

        <View style={modal.field}>
          <Ionicons name="people-outline" size={17} color="rgba(255,255,255,0.30)" />
          <TextInput
            style={modal.input}
            placeholder="Nom du groupe"
            placeholderTextColor="rgba(255,255,255,0.28)"
            value={name}
            onChangeText={setName}
          />
        </View>

        {selectedMembers.length > 0 && (
          <View style={modal.chips}>
            {selectedMembers.map((m) => (
              <Pressable key={m.userId} style={modal.chip} onPress={() => toggleMember(m)}>
                <Text style={modal.chipText}>{m.username}</Text>
                <Ionicons name="close" size={12} color="#007AFF" />
              </Pressable>
            ))}
          </View>
        )}

        <View style={modal.searchBar}>
          <Ionicons name="search" size={16} color="rgba(255,255,255,0.30)" />
          <TextInput
            style={modal.searchInput}
            placeholder="Rechercher un membre..."
            placeholderTextColor="rgba(255,255,255,0.28)"
            value={memberQuery}
            onChangeText={setMemberQuery}
            onSubmitEditing={handleSearch}
          />
          {memberQuery.length >= 2 && (
            <Pressable onPress={handleSearch}>
              <Ionicons name="arrow-forward-circle" size={22} color="#007AFF" />
            </Pressable>
          )}
        </View>

        <FlatList
          data={searchResults}
          keyExtractor={(item) => item.userId}
          renderItem={({ item }) => {
            const selected = !!selectedMembers.find((m) => m.userId === item.userId);
            return (
              <Pressable
                style={[modal.memberItem, selected && modal.memberItemSelected]}
                onPress={() => toggleMember(item)}
              >
                <GlassAvatar letter={item.username[0]} size={36} colors={['#34C759', '#30D158']} />
                <Text style={modal.memberName}>{item.username}</Text>
                <Ionicons
                  name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                  size={22}
                  color={selected ? '#30D158' : 'rgba(255,255,255,0.30)'}
                />
              </Pressable>
            );
          }}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  list: { paddingTop: 8 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 18,
    gap: 13,
  },
  itemPressed: {
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  info: { flex: 1 },
  name: { color: '#fff', fontSize: 16, fontWeight: '600', letterSpacing: -0.1 },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 3,
  },
  sub: { color: 'rgba(255,255,255,0.30)', fontSize: 12 },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginLeft: 81,
  },
  empty: { alignItems: 'center', paddingTop: 100, gap: 10 },
  emptyText: { color: 'rgba(255,255,255,0.75)', fontSize: 18, fontWeight: '600', marginTop: 4 },
  emptyHint: { color: 'rgba(255,255,255,0.35)', fontSize: 14, textAlign: 'center', paddingHorizontal: 32 },
  fab: {
    position: 'absolute',
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    overflow: 'hidden',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.40,
    shadowRadius: 14,
  },
  fabFill: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});

const modal = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#060610', padding: 16 },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  headerBtn: { minWidth: 70 },
  title: { color: '#fff', fontSize: 17, fontWeight: '600' },
  cancel: { color: '#FF3B30', fontSize: 16 },
  create: { color: '#007AFF', fontSize: 16, fontWeight: '600', textAlign: 'right' },

  field: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 10,
    marginBottom: 14,
  },
  input: { flex: 1, color: '#fff', fontSize: 16 },

  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.16)',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 10,
    marginBottom: 14,
  },
  searchInput: { flex: 1, color: '#fff', fontSize: 15 },

  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(0,122,255,0.15)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderWidth: 0.5,
    borderColor: 'rgba(0,122,255,0.35)',
  },
  chipText: { color: '#007AFF', fontSize: 14 },

  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
    borderRadius: 14,
    marginVertical: 2,
  },
  memberItemSelected: {
    backgroundColor: 'rgba(48,209,88,0.08)',
  },
  memberName: { flex: 1, color: '#fff', fontSize: 15 },
});
