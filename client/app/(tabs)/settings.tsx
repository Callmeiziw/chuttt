import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet, Alert, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuthStore } from '../../src/store/useAuthStore';
import { computeFingerprint } from '../../src/crypto/keyManager';
import { disconnectSocket } from '../../src/socket/socketClient';
import { GradientBackground } from '../../src/components/GradientBackground';

export default function SettingsScreen() {
  const { userId, username, publicKey, clearAuth } = useAuthStore();
  const [showFingerprint, setShowFingerprint] = useState(false);
  const insets = useSafeAreaInsets();
  const fingerprint = publicKey ? computeFingerprint(publicKey) : null;

  async function handleLogout() {
    Alert.alert('Déconnexion', 'Voulez-vous vous déconnecter ?', [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Déconnecter', style: 'destructive',
        onPress: async () => {
          disconnectSocket();
          await clearAuth();
          router.replace('/(auth)/login');
        },
      },
    ]);
  }

  return (
    <GradientBackground>
      <ScrollView
        contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile */}
        <View style={styles.profileCard}>
          <View style={styles.avatarWrap}>
            <LinearGradient
              colors={['#0A84FF', '#5E5CE6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={StyleSheet.absoluteFill}
            />
            <Text style={styles.avatarLetter}>{(username?.[0] ?? '?').toUpperCase()}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{username}</Text>
            <Text style={styles.profileId}>{userId?.slice(0, 16)}…</Text>
          </View>
        </View>

        {/* Security */}
        <Text style={styles.sectionLabel}>Sécurité</Text>
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={() => setShowFingerprint(!showFingerprint)}>
            <View style={[styles.rowIcon, { backgroundColor: 'rgba(10,132,255,0.15)' }]}>
              <Ionicons name="key-outline" size={15} color="#0A84FF" />
            </View>
            <Text style={styles.rowLabel}>Empreinte de clé</Text>
            <Ionicons
              name={showFingerprint ? 'chevron-up' : 'chevron-down'}
              size={15}
              color="rgba(245,245,247,0.25)"
            />
          </Pressable>

          {showFingerprint && fingerprint && (
            <View style={styles.fpBox}>
              <Text style={styles.fpText}>{fingerprint}</Text>
              <Text style={styles.fpNote}>Partagez ceci avec vos contacts pour vérifier la sécurité.</Text>
            </View>
          )}

          <View style={styles.rowDivider} />

          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: 'rgba(50,215,75,0.15)' }]}>
              <Ionicons name="lock-closed-outline" size={15} color="#32D74B" />
            </View>
            <Text style={styles.rowLabel}>Chiffrement</Text>
            <Text style={styles.rowBadge}>X25519 · NaCl</Text>
          </View>

          <View style={styles.rowDivider} />

          <View style={styles.row}>
            <View style={[styles.rowIcon, { backgroundColor: 'rgba(50,215,75,0.15)' }]}>
              <Ionicons name="phone-portrait-outline" size={15} color="#32D74B" />
            </View>
            <Text style={styles.rowLabel}>Clé privée</Text>
            <Text style={styles.rowBadge}>Sur l'appareil</Text>
          </View>
        </View>

        {/* Account */}
        <Text style={styles.sectionLabel}>Compte</Text>
        <View style={styles.card}>
          <Pressable style={styles.row} onPress={handleLogout}>
            <View style={[styles.rowIcon, { backgroundColor: 'rgba(255,69,58,0.15)' }]}>
              <Ionicons name="log-out-outline" size={15} color="#FF453A" />
            </View>
            <Text style={[styles.rowLabel, { color: '#FF453A' }]}>Déconnexion</Text>
            <Ionicons name="chevron-forward" size={15} color="rgba(245,245,247,0.20)" />
          </Pressable>
        </View>

        <Text style={styles.footer}>
          Chuttt · Messagerie chiffrée de bout en bout{'\n'}
          Le serveur ne peut jamais lire vos messages.
        </Text>
      </ScrollView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  scroll: { padding: 20, paddingTop: 12 },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 20,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.10)',
    padding: 20,
    marginBottom: 32,
  },
  avatarWrap: {
    width: 56,
    height: 56,
    borderRadius: 18,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarLetter: {
    fontFamily: 'Inter_700Bold',
    fontSize: 22,
    color: '#FFFFFF',
  },
  profileInfo: { flex: 1 },
  profileName: {
    fontFamily: 'Inter_700Bold',
    fontSize: 19,
    color: '#F5F5F7',
    letterSpacing: -0.3,
  },
  profileId: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: 'rgba(245,245,247,0.35)',
    marginTop: 3,
    letterSpacing: 0.2,
  },

  sectionLabel: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: 'rgba(245,245,247,0.38)',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 10,
    marginLeft: 4,
  },
  card: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 18,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.09)',
    overflow: 'hidden',
    marginBottom: 28,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 16,
    gap: 12,
  },
  rowIcon: {
    width: 30,
    height: 30,
    borderRadius: 9,
    justifyContent: 'center',
    alignItems: 'center',
  },
  rowLabel: {
    fontFamily: 'Inter_500Medium',
    fontSize: 15,
    color: 'rgba(245,245,247,0.88)',
    flex: 1,
  },
  rowBadge: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 12,
    color: '#32D74B',
    backgroundColor: 'rgba(50,215,75,0.12)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    overflow: 'hidden',
  },
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginHorizontal: 16,
  },

  fpBox: {
    margin: 12,
    padding: 14,
    backgroundColor: 'rgba(50,215,75,0.07)',
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: 'rgba(50,215,75,0.22)',
  },
  fpText: {
    fontFamily: 'Inter_500Medium',
    fontSize: 11,
    color: '#32D74B',
    letterSpacing: 1.5,
    lineHeight: 22,
  },
  fpNote: {
    fontFamily: 'Inter_400Regular',
    fontSize: 11,
    color: 'rgba(245,245,247,0.32)',
    marginTop: 8,
    lineHeight: 16,
  },

  footer: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: 'rgba(245,245,247,0.18)',
    textAlign: 'center',
    lineHeight: 19,
    marginTop: 4,
  },
});
