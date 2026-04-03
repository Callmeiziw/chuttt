import React from 'react';
import { Pressable, Text, StyleSheet, ViewStyle, StyleProp, ActivityIndicator, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { BlurView } from 'expo-blur';
import { ACCENT_START, ACCENT_END, GLASS_BORDER, RADIUS_PILL, SHADOW_GLOW_ACCENT, FONT_SEMIBOLD } from '../theme/tokens';

interface Props {
  label: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'glass';
  style?: StyleProp<ViewStyle>;
}

export function GlassButton({ label, onPress, loading, disabled, variant = 'primary', style }: Props) {
  const isDisabled = disabled || loading;

  if (variant === 'glass') {
    return (
      <Pressable style={[styles.pill, isDisabled && styles.disabled, style]} onPress={onPress} disabled={isDisabled}>
        <BlurView tint="systemThinMaterialDark" intensity={80} style={StyleSheet.absoluteFill} />
        <View pointerEvents="none" style={styles.glassRing} />
        <Text style={styles.label}>{label}</Text>
      </Pressable>
    );
  }

  return (
    <Pressable
      style={[styles.pill, SHADOW_GLOW_ACCENT, isDisabled && styles.disabled, style]}
      onPress={onPress}
      disabled={isDisabled}
    >
      <LinearGradient
        colors={[ACCENT_START, ACCENT_END]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={styles.fill}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.label}>{label}</Text>
        )}
      </LinearGradient>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    height: 54,
    borderRadius: RADIUS_PILL,
    overflow: 'hidden',
    marginTop: 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  fill: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'center',
    alignItems: 'center',
  },
  glassRing: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 0.5,
    borderColor: GLASS_BORDER,
    borderRadius: RADIUS_PILL,
  },
  label: {
    fontFamily: FONT_SEMIBOLD,
    color: '#FFFFFF',
    fontSize: 16,
    letterSpacing: 0.1,
  },
  disabled: { opacity: 0.45 },
});
