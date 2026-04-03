import React, { useState } from 'react';
import { View, Text, TextInput, FlatList, Pressable, StyleSheet, ActivityIndicator, Alert } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { searchUsers } from '../../src/api/contacts';
import { createConversationApi } from '../../src/api/conversations';
import { User } from '../../src/types/user';
import { GradientBackground } from '../../src/components/GradientBackground';
import { GlassAvatar } from '../../src/components/GlassAvatar';

export default function ContactsScreen() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [starting, setStarting] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  async function handleSearch() {
    if (query.trim().length < 2) return;
    setLoading(true);
    try {
      const users = await searchUsers(query.trim());
      setResults(users);
    } catch {
      Alert.alert('Erreur', 'Impossible de rechercher.');
    } finally {
      setLoading(false);
    }
  }

  async function startConversation(user: User) {
    setStarting(user.userId);
    try {
      const { conversationId } = await createConversationApi(user.userId);
      router.push({
        pathname: '/conversation/[id]',
        params: { id: conversationId, otherUsername: user.username, otherPublicKey: user.publicKey, otherUserId: user.userId },
      });
    } catch {
      Alert.alert('Erreur', 'Impossible de démarrer la conversation.');
    } finally {
      setStarting(null);
    }
  }

  return (
    <GradientBackground>
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search-outline" size={16} color="rgba(245,245,247,0.30)" />
          <TextInput
            style={styles.searchInput}
            placeholder="Rechercher un utilisateur..."
            placeholderTextColor="rgba(245,245,247,0.26)"
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={handleSearch}
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
          />
          {loading ? (
            <ActivityIndicator color="#0A84FF" size="small" />
          ) : query.length >= 2 ? (
            <Pressable onPress={handleSearch} style={styles.searchGo}>
              <LinearGradient colors={['#0A84FF', '#5E5CE6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={styles.searchGoFill}>
                <Ionicons name="arrow-forward" size={13} color="#fff" />
              </LinearGradient>
            </Pressable>
          ) : null}
        </View>
      </View>

      <FlatList
        data={results}
        keyExtractor={(item) => item.userId}
        contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="person-add-outline" size={30} color="rgba(245,245,247,0.28)" />
            </View>
            <Text style={styles.emptyTitle}>
              {query.length < 2 ? 'Rechercher un utilisateur' : !loading ? 'Aucun résultat' : ''}
            </Text>
            {query.length < 2 && (
              <Text style={styles.emptyHint}>Entrez au moins 2 caractères</Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
            onPress={() => startConversation(item)}
          >
            <GlassAvatar letter={item.username[0]} size={50} colors={['#30D158', '#34C759']} />
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.username}</Text>
              <View style={styles.verifiedRow}>
                <Ionicons name="shield-checkmark" size={11} color="#32D74B" />
                <Text style={styles.verifiedText}>Clé vérifiée</Text>
              </View>
            </View>
            {starting === item.userId ? (
              <ActivityIndicator color="#0A84FF" size="small" />
            ) : (
              <View style={styles.writeBtn}>
                <Text style={styles.writeBtnText}>Écrire</Text>
                <Ionicons name="arrow-forward" size={12} color="#0A84FF" />
              </View>
            )}
          </Pressable>
        )}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
      />
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  searchWrap: { padding: 14, paddingBottom: 8 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 16,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.11)',
    paddingHorizontal: 14,
    height: 48,
  },
  searchInput: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: '#F5F5F7',
  },
  searchGo: {},
  searchGoFill: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 20,
    gap: 14,
  },
  itemPressed: { backgroundColor: 'rgba(255,255,255,0.04)' },
  itemInfo: { flex: 1 },
  itemName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#F5F5F7',
    letterSpacing: -0.2,
  },
  verifiedRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  verifiedText: { fontFamily: 'Inter_400Regular', fontSize: 12, color: '#32D74B' },
  writeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(10,132,255,0.12)',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderWidth: 0.5,
    borderColor: 'rgba(10,132,255,0.28)',
  },
  writeBtnText: { fontFamily: 'Inter_600SemiBold', fontSize: 13, color: '#0A84FF' },
  sep: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginLeft: 84,
  },

  empty: { alignItems: 'center', paddingTop: 80, gap: 12 },
  emptyIcon: {
    width: 68,
    height: 68,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.09)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: { fontFamily: 'Inter_600SemiBold', fontSize: 16, color: 'rgba(245,245,247,0.60)' },
  emptyHint: { fontFamily: 'Inter_400Regular', fontSize: 14, color: 'rgba(245,245,247,0.30)' },
});
