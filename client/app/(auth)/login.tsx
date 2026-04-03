import React, { useState, useRef, useEffect } from 'react';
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
  Animated,
} from 'react-native';
import { router, Link } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { loginApi } from '../../src/api/auth';
import { useAuthStore } from '../../src/store/useAuthStore';
import { loadKeyPair, generateAndSaveKeyPair } from '../../src/crypto/keyManager';
import { connectSocket } from '../../src/socket/socketClient';
import { useKeyStore } from '../../src/store/useKeyStore';
import { GradientBackground } from '../../src/components/GradientBackground';

export default function LoginScreen() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const setAuth = useAuthStore((s) => s.setAuth);
  const cachePublicKey = useKeyStore((s) => s.cachePublicKey);

  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroY = useRef(new Animated.Value(-20)).current;
  const formOpacity = useRef(new Animated.Value(0)).current;
  const formY = useRef(new Animated.Value(20)).current;
  const footerOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(120, [
      Animated.parallel([
        Animated.timing(heroOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(heroY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      ]),
      Animated.parallel([
        Animated.timing(formOpacity, { toValue: 1, duration: 500, useNativeDriver: true }),
        Animated.spring(formY, { toValue: 0, useNativeDriver: true, tension: 80, friction: 10 }),
      ]),
      Animated.timing(footerOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
    ]).start();
  }, []);

  async function handleLogin() {
    if (!username.trim() || !password.trim()) {
      Alert.alert('Champs requis', 'Veuillez remplir tous les champs.');
      return;
    }
    setLoading(true);
    try {
      const { userId, token, publicKey } = await loginApi(username.trim(), password);
      await setAuth(userId, username.trim(), token, publicKey);
      cachePublicKey(userId, publicKey);
      let keyPair = await loadKeyPair();
      if (!keyPair) keyPair = await generateAndSaveKeyPair();
      await connectSocket(token);
      router.replace('/(tabs)');
    } catch (err: any) {
      const msg = err?.response?.data?.error ?? 'Identifiants incorrects.';
      Alert.alert('Connexion impossible', msg);
    } finally {
      setLoading(false);
    }
  }

  return (
    <GradientBackground>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.flex}>
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {/* Hero */}
          <Animated.View style={[styles.hero, { opacity: heroOpacity, transform: [{ translateY: heroY }] }]}>
            <View style={styles.logoMark}>
              <LinearGradient
                colors={['#0A84FF', '#5E5CE6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="lock-closed" size={28} color="#fff" />
            </View>
            <Text style={styles.appName}>Chuttt</Text>
            <Text style={styles.tagline}>Messagerie chiffrée de bout en bout</Text>
          </Animated.View>

          {/* Form */}
          <Animated.View style={[styles.form, { opacity: formOpacity, transform: [{ translateY: formY }] }]}>
            <View style={styles.inputGroup}>
              <View style={styles.inputRow}>
                <Ionicons name="person-outline" size={16} color="rgba(245,245,247,0.30)" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Nom d'utilisateur"
                  placeholderTextColor="rgba(245,245,247,0.28)"
                  value={username}
                  onChangeText={setUsername}
                  autoCapitalize="none"
                  autoCorrect={false}
                />
              </View>
              <View style={styles.inputDivider} />
              <View style={styles.inputRow}>
                <Ionicons name="key-outline" size={16} color="rgba(245,245,247,0.30)" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  placeholder="Mot de passe"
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
            </View>

            <Pressable
              style={[styles.primaryBtn, loading && styles.primaryBtnDisabled]}
              onPress={handleLogin}
              disabled={loading}
            >
              <LinearGradient
                colors={['#0A84FF', '#5E5CE6']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={styles.primaryBtnFill}
              >
                {loading ? (
                  <Text style={styles.primaryBtnText}>Connexion…</Text>
                ) : (
                  <Text style={styles.primaryBtnText}>Se connecter</Text>
                )}
              </LinearGradient>
            </Pressable>

            <Link href="/(auth)/register" style={styles.secondaryLink} asChild>
              <Pressable style={styles.secondaryBtn}>
                <Text style={styles.secondaryBtnText}>
                  Pas encore de compte ?{' '}
                  <Text style={styles.secondaryBtnAccent}>Créer un compte</Text>
                </Text>
              </Pressable>
            </Link>
          </Animated.View>

          {/* Footer */}
          <Animated.View style={[styles.footer, { opacity: footerOpacity }]}>
            <Ionicons name="shield-checkmark-outline" size={12} color="rgba(245,245,247,0.22)" />
            <Text style={styles.footerText}>Vos messages ne peuvent être lus que par vous</Text>
          </Animated.View>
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
    gap: 0,
  },

  hero: {
    alignItems: 'center',
    marginBottom: 48,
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
    shadowColor: '#0A84FF',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.45,
    shadowRadius: 24,
  },
  appName: {
    fontFamily: 'Inter_800ExtraBold',
    fontSize: 40,
    color: '#F5F5F7',
    letterSpacing: -1.5,
  },
  tagline: {
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: 'rgba(245,245,247,0.45)',
    letterSpacing: 0.1,
  },

  form: {
    gap: 14,
  },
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
    paddingVertical: 17,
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
    justifyContent: 'center',
  },
  primaryBtnText: {
    fontFamily: 'Inter_600SemiBold',
    fontSize: 16,
    color: '#FFFFFF',
    letterSpacing: 0.1,
  },

  secondaryLink: {},
  secondaryBtn: {
    alignItems: 'center',
    paddingVertical: 8,
  },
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
