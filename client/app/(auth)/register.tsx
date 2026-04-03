import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { router, Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { registerApi } from '../../src/api/auth';
import { useAuthStore } from '../../src/store/useAuthStore';
import { generateAndSaveKeyPair } from '../../src/crypto/keyManager';
import { connectSocket } from '../../src/socket/socketClient';
import { toBase64 } from '../../src/crypto/utils';
import { useKeyStore } from '../../src/store/useKeyStore';
import { GradientBackground } from '../../src/components/GradientBackground';

export default function RegisterScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const cachePublicKey = useKeyStore((s) => s.cachePublicKey);

  async function handleRegister() {
    if (!username.trim() || !password || !confirm) {
      Alert.alert('Champs requis', 'Veuillez remplir tous les champs.');
      return;
    }
    if (password !== confirm) {
      Alert.alert('Erreur', 'Les mots de passe ne correspondent pas.');
      return;
    }
    if (password.length < 8) {
      Alert.alert('Erreur', 'Le mot de passe doit faire au moins 8 caractères.');
      return;
    }
    setLoading(true);
    try {
      const keyPair = await generateAndSaveKeyPair();
      const publicKeyB64 = toBase64(keyPair.publicKey);
      const { userId, token } = await registerApi(username.trim(), password, publicKeyB64);
      await setAuth(userId, username.trim(), token, publicKeyB64);
      cachePublicKey(userId, publicKeyB64);
      await connectSocket(token);
      router.replace('/(tabs)');
    } catch (err: any) {
      if (err?.response?.status === 409) {
        Alert.alert('Erreur', "Ce nom d'utilisateur est déjà pris.");
      } else {
        const detail = err?.response?.data?.error ?? err?.message ?? String(err);
        Alert.alert('Erreur', detail);
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <GradientBackground>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Hero */}
          <View style={styles.hero}>
            <View style={styles.logoMark}>
              <LinearGradient
                colors={['#32D74B', '#0A84FF']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="shield-checkmark" size={28} color="#fff" />
            </View>
            <Text style={styles.title}>Créer un compte</Text>
            <Text style={styles.subtitle}>Votre clé de chiffrement restera sur cet appareil.</Text>
          </View>

          {/* Form */}
          <View style={styles.form}>
            <View style={styles.inputGroup}>
              <View style={styles.inputRow}>
                <Ionicons name="person-outline" size={16} color="rgba(245,245,247,0.30)" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Nom d'utilisateur (3–32 caractères)"
                  placeholderTextColor="rgba(245,245,247,0.28)"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={32}
                />
              </View>
              <View style={styles.inputDivider} />
              <View style={styles.inputRow}>
                <Ionicons name="key-outline" size={16} color="rgba(245,245,247,0.30)" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mot de passe (min. 8 caractères)"
                  placeholderTextColor="rgba(245,245,247,0.28)"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPass}
                />
                <Pressable onPress={() => setShowPass(!showPass)} style={styles.eyeBtn}>
                  <Ionicons
                    name={showPass ? 'eye-off-outline' : 'eye-outline'}
                    size={16}
                    color="rgba(245,245,247,0.30)"
                  />
                </Pressable>
              </View>
              <View style={styles.inputDivider} />
              <View style={styles.inputRow}>
                <Ionicons name="checkmark-circle-outline" size={16} color="rgba(245,245,247,0.30)" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Confirmer le mot de passe"
                  placeholderTextColor="rgba(245,245,247,0.28)"
                  value={confirm}
                  onChangeText={setConfirm}
                  secureTextEntry={!showPass}
                />
              </View>
            </View>

            <Pressable
              style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
              onPress={handleRegister}
              disabled={loading}
            >
              <LinearGradient
                colors={['#0A84FF', '#5E5CE6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtnFill}
              >
                <Text style={styles.primaryBtnText}>
                  {loading ? 'Création...' : 'Créer le compte'}
                </Text>
              </LinearGradient>
            </Pressable>

            <Link href="/(auth)/login" style={styles.secondaryLink} asChild>
              <Pressable style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>
                  Déjà un compte ?{' '}
                  <Text style={styles.secondaryBtnAccent}>Se connecter</Text>
                </Text>
              </Pressable>
            </Link>
          </View>

          {/* Footer */}
          <View style={styles.footer}>
            <Ionicons name="lock-closed-outline" size={12} color="rgba(245,245,247,0.22)" />
            <Text style={styles.footerText}>Clé privée générée localement · Jamais transmise</Text>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: 28,
    paddingVertical: 60,
  },

  hero: {
    alignItems: 'center',
    marginBottom: 44,
    gap: 12,
  },
  logoMark: {
    width: 72,
    height: 72,
    borderRadius: 22,
    overflow: 'hidden',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 4,
    shadowColor: '#32D74B',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.35,
    shadowRadius: 24,
  },
  title: {
    fontFamily: 'Inter_700Bold',
    fontSize: 30,
    color: '#F5F5F7',
    letterSpacing: -0.8,
  },
  subtitle: {
    fontFamily: 'Inter_400Regular',
    fontSize: 14,
    color: 'rgba(245,245,247,0.42)',
    textAlign: 'center',
  },

  form: { gap: 14 },
  inputGroup: {
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: 18,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.12)',
    overflow: 'hidden',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 4,
    gap: 12,
  },
  inputIcon: {},
  input: {
    flex: 1,
    fontFamily: 'Inter_400Regular',
    fontSize: 16,
    color: '#F5F5F7',
    paddingVertical: 16,
  },
  eyeBtn: { padding: 6 },
  inputDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: 'rgba(255,255,255,0.09)',
    marginHorizontal: 18,
  },

  primaryBtn: {
    borderRadius: 16,
    overflow: 'hidden',
    shadowColor: '#0A84FF',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.40,
    shadowRadius: 16,
  },
  primaryBtnDisabled: { opacity: 0.65 },
  primaryBtnFill: {
    paddingVertical: 18,
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
  },

  secondaryLink: {},
  secondaryBtn: { alignItems: 'center', paddingVertical: 8 },
  secondaryBtnText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: 'rgba(245,245,247,0.40)',
  },
  secondaryBtnAccent: {
    fontFamily: 'Inter_600SemiBold',
    color: '#0A84FF',
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 40,
  },
  footerText: {
    fontFamily: 'Inter_400Regular',
    fontSize: 12,
    color: 'rgba(245,245,247,0.22)',
  },
});
