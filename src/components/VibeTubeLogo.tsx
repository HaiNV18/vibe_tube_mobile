import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS } from '../theme/colors';

interface VibeTubeLogoProps {
  compact?: boolean;
}

export function VibeTubeLogo({ compact = false }: VibeTubeLogoProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.iconBadge, compact && styles.iconBadgeCompact]}>
        <Ionicons
          name="play"
          size={compact ? 14 : 16}
          color={COLORS.white}
          style={styles.playIcon}
        />
      </View>
      <Text style={[styles.wordmark, compact && styles.wordmarkCompact]}>
        <Text style={styles.vibeText}>Vibe</Text>
        <Text style={styles.tubeText}>Tube</Text>
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  iconBadge: {
    width: 34,
    height: 24,
    borderRadius: 7,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconBadgeCompact: {
    width: 28,
    height: 20,
    borderRadius: 6,
  },
  playIcon: {
    marginLeft: 2,
  },
  wordmark: {
    fontSize: 21,
    fontWeight: '800',
    letterSpacing: -0.6,
  },
  wordmarkCompact: {
    fontSize: 18,
  },
  vibeText: {
    color: COLORS.textPrimary,
  },
  tubeText: {
    color: COLORS.primary,
  },
});
