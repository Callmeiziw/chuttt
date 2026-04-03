import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

interface Props {
  letter: string;
  size?: number;
  colors?: [string, string];
}

export function GlassAvatar({ letter, size = 48, colors = ['#0A84FF', '#5E5CE6'] }: Props) {
  const radius = size * 0.32;
  return (
    <View style={[styles.shadow, { width: size, height: size, borderRadius: radius, shadowColor: colors[0] }]}>
      <LinearGradient
        colors={colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.gradient, { borderRadius: radius }]}
      >
        <Text style={[styles.letter, { fontSize: size * 0.38 }]}>{letter?.toUpperCase()}</Text>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  shadow: {
    overflow: 'hidden',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.30,
    shadowRadius: 8,
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  letter: {
    fontFamily: 'Inter_700Bold',
    color: '#fff',
    letterSpacing: -0.5,
  },
});
