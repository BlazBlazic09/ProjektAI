import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';

import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '../../constants/lifeosTheme';

interface SectionCardProps {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
  style?: ViewStyle;
}

export function SectionCard({ title, subtitle, children, style }: SectionCardProps) {
  return (
    <View style={[styles.card, style]}>
      {title && <Text style={styles.title}>{title}</Text>}
      {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: LifeOSColors.surface,
    borderWidth: 1,
    borderColor: LifeOSColors.border,
    borderRadius: LifeOSRadius.lg,
    padding: LifeOSSpacing.lg,
    marginBottom: LifeOSSpacing.md,
  },
  title: {
    color: LifeOSColors.textPrimary,
    fontSize: 16,
    fontWeight: '600',
  },
  subtitle: {
    color: LifeOSColors.textMuted,
    fontSize: 12,
    marginTop: 2,
    marginBottom: LifeOSSpacing.md,
  },
});
