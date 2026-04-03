import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  Pressable,
  StyleSheet,
  ActivityIndicator,
  RefreshControl,
  Animated,
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getConversationsApi } from '../../src/api/conversations';
import { GradientBackground } from '../../src/components/GradientBackground';
import { GlassAvatar } from '../../src/components/GlassAvatar';

interface Conversation {
  id: string;
  otherUser: { userId: string; username: string; publicKey: string };
  lastMessageAt: number | null;
}

function AnimatedItem({ index, children }: { index: number; children: React.ReactNode }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    Animated.sequence([
      Animated.delay(index * 55),
      Animated.parallel([
        Animated.timing(opacity, { toValue: 1, duration: 260, useNativeDriver: true }),
        Animated.spring(translateX, { toValue: 0, useNativeDriver: true, tension: 120, friction: 10 }),
      ]),
    ]).start();
  }, []);

  return (
    <Animated.View style={{ opacity, transform: [{ translateX }] }}>
      {children}
    </Animated.View>
  );
}

export default function ConversationsScreen() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const insets = useSafeAreaInsets();

  useEffect(() => { loadConversations(); }, []);

  async function loadConversations() {
    try {
      const data = await getConversationsApi();
      setConversations(data);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }

  function openConversation(conv: Conversation) {
    router.push({
      pathname: '/conversation/[id]',
      params: {
        id: conv.id,
        otherUsername: conv.otherUser.username,
        otherPublicKey: conv.otherUser.publicKey,
        otherUserId: conv.otherUser.userId,
      },
    });
  }

  if (loading) {
    return (
      <GradientBackground>
        <View style={styles.center}>
          <ActivityIndicator color="#0A84FF" />
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <FlatList
        data={conversations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: insets.bottom + 90 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => { setRefreshing(true); loadConversations(); }}
            tintColor="#0A84FF"
          />
        }
        ListHeaderComponent={
          conversations.length > 0 ? (
            <View style={styles.listHeader}>
              <Text style={styles.listCount}>{conversations.length} conversation{conversations.length > 1 ? 's' : ''}</Text>
            </View>
          ) : null
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={styles.emptyIcon}>
              <Ionicons name="chatbubbles-outline" size={32} color="rgba(245,245,247,0.30)" />
            </View>
            <Text style={styles.emptyTitle}>Aucune conversation</Text>
            <Text style={styles.emptyHint}>Recherchez un contact pour commencer</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <AnimatedItem index={index}>
            <Pressable
              style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
              onPress={() => openConversation(item)}
            >
              <GlassAvatar letter={item.otherUser.username[0]} size={50} />
              <View style={styles.itemBody}>
                <Text style={styles.itemName} numberOfLines={1}>{item.otherUser.username}</Text>
                <Text style={styles.itemSub} numberOfLines={1}>Chiffré de bout en bout</Text>
              </View>
              <View style={styles.itemMeta}>
                {item.lastMessageAt && (
                  <Text style={styles.itemTime}>{formatDate(item.lastMessageAt)}</Text>
                )}
                <Ionicons name="chevron-forward" size={13} color="rgba(245,245,247,0.18)" />
              </View>
            </Pressable>
          </AnimatedItem>
        )}
        ItemSeparatorComponent={() => <View style={styles.sep} />}
      />
    </GradientBackground>
  );
}

function formatDate(ms: number): string {
  const d = new Date(ms);
  const now = new Date();
  if (d.toDateString() === now.toDateString()) {
    return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  }
  return d.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' });
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  listHeader: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 8,
  },
  listCount: {
    fontFamily: 'Inter_500Medium',
    fontSize: 12,
    color: 'rgba(245,245,247,0.30)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
  },

  item: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
    paddingHorizontal: 20,
    gap: 14,
  },
  itemPressed: { backgroundColor: 'rgba(255,255,255,0.04)' },
  itemBody: { flex: 1 },
  itemName: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#F5F5F7',
    letterSpacing: -0.2,
  },
  itemSub: {
    fontFamily: 'Inter_400Regular',
    fontSize: 13,
    color: 'rgba(245,245,247,0.32)',
    marginTop: 3,
  },
  itemMeta: {
    alignItems: 'flex-end',
    gap: 5,
  },
  itemTime: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: 'rgba(245,245,247,0.30)',
  },
  sep: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginLeft: 84,
  },

  empty: { alignItems: 'center', paddingTop: 100, gap: 12 },
  emptyIcon: {
    width: 72,
    height: 72,
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.10)',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 17,
    color: 'rgba(245,245,247,0.70)',
  },
  emptyHint: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: 'rgba(245,245,247,0.32)',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
});
