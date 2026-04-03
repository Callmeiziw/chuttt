import React from 'react';
import { Modal, View, Text, Pressable, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import { computeFingerprint } from '../crypto/keyManager';

interface Props {
  visible: boolean;
  onClose: () => void;
  myPublicKey: string;
  otherPublicKey: string;
  otherUsername: string;
}

export function KeyFingerprintModal({ visible, onClose, myPublicKey, otherPublicKey, otherUsername }: Props) {
  const myFingerprint = computeFingerprint(myPublicKey);
  const otherFingerprint = computeFingerprint(otherPublicKey);

  return (
    <Modal visible={visible} transparent animationType="slide">
      <View style={styles.overlay}>
        <View style={styles.sheetWrapper}>
          <BlurView tint="systemMaterialDark" intensity={95} style={StyleSheet.absoluteFill} />
          <View pointerEvents="none" style={styles.sheetTopBorder} />

          <View style={styles.handle} />

          <View style={styles.titleRow}>
            <Ionicons name="shield-checkmark" size={22} color="#30D158" />
            <Text style={styles.title}>Vérification de sécurité</Text>
          </View>
          <Text style={styles.subtitle}>
            Comparez ces empreintes avec {otherUsername} via un autre canal sécurisé pour confirmer qu'il n'y a pas d'interception.
          </Text>

          <View style={styles.fpBox}>
            <Text style={styles.fpLabel}>Votre clé publique</Text>
            <Text style={styles.fingerprint}>{myFingerprint}</Text>
          </View>

          <View style={styles.fpBox}>
            <Text style={styles.fpLabel}>Clé de {otherUsername}</Text>
            <Text style={styles.fingerprint}>{otherFingerprint}</Text>
          </View>

          <Text style={styles.note}>
            Si les empreintes correspondent, votre conversation est sécurisée.
          </Text>

          <Pressable style={styles.closeBtn} onPress={onClose}>
            <LinearGradient
              colors={['#007AFF', '#5856D6']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.closeFill}
            >
              <View pointerEvents="none" style={styles.closeSpecular} />
              <Text style={styles.closeBtnText}>Fermer</Text>
            </LinearGradient>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheetWrapper: {
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    overflow: 'hidden',
    padding: 24,
    paddingBottom: 44,
  },
  sheetTopBorder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 0.5,
    backgroundColor: 'rgba(255,255,255,0.20)',
    zIndex: 10,
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignSelf: 'center',
    marginBottom: 22,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 10,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 20,
    fontWeight: '700',
  },
  subtitle: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 22,
    lineHeight: 20,
  },
  fpBox: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 14,
    marginBottom: 10,
  },
  fpLabel: {
    color: 'rgba(255,255,255,0.38)',
    fontSize: 11,
    fontWeight: '600',
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 8,
  },
  fingerprint: {
    color: '#30D158',
    fontSize: 12,
    fontFamily: 'monospace',
    letterSpacing: 1.5,
    lineHeight: 22,
  },
  note: {
    color: 'rgba(255,255,255,0.28)',
    fontSize: 12,
    textAlign: 'center',
    marginTop: 6,
    lineHeight: 18,
  },
  closeBtn: {
    marginTop: 22,
    borderRadius: 50,
    overflow: 'hidden',
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
  },
  closeFill: {
    paddingVertical: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeSpecular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.28)',
  },
  closeBtnText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
