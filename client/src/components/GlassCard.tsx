import React from 'react';
import { View, StyleSheet, ViewStyle, StyleProp } from 'react-native';
import { BlurView } from 'expo-blur';
import { GLASS_BORDER, GLASS_SPECULAR, RADIUS_LG, SHADOW_GLASS } from '../theme/tokens';

interface Props {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  borderRadius?: number;
  noSpecular?: boolean;
}

export function GlassCard({
  children,
  style,
  borderRadius = RADIUS_LG,
  noSpecular = false,
}: Props) {
  return (
    <View style={[styles.wrapper, SHADOW_GLASS, { borderRadius }, style]}>
      {/* Native iOS blur — liquid glass on iOS 26+, frosted glass on older */}
      <BlurView
        tint="systemUltraThinMaterialDark"
        intensity={90}
        style={StyleSheet.absoluteFill}
      />
      {/* Subtle dark tint for depth */}
      <View pointerEvents="none" style={styles.darkTint} />
      {/* Content */}
      <View>{children}</View>
      {/* Border */}
      <View pointerEvents="none" style={[styles.border, { borderRadius }]} />
      {/* Specular top edge */}
      {!noSpecular && (
        <View
          pointerEvents="none"
          style={[styles.specular, { borderTopLeftRadius: borderRadius, borderTopRightRadius: borderRadius }]}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    overflow: 'hidden',
  },
  darkTint: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,15,0.22)',
  },
  border: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 0.5,
    borderColor: GLASS_BORDER,
  },
  specular: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 1,
    backgroundColor: GLASS_SPECULAR,
  },
});
