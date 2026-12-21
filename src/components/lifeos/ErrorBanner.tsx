import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { LifeOSColors, LifeOSRadius, LifeOSSpacing } from '../../constants/lifeosTheme';

interface ErrorBannerProps {
  message: string;
  onRetry?: () => void;
  onDismiss?: () => void;
}

export function ErrorBanner({ message, onRetry, onDismiss }: ErrorBannerProps) {
  return (
    <View style={styles.container} accessibilityRole="alert">
      <Text style={styles.message}>{message}</Text>
      {(onRetry || onDismiss) && (
        <View style={styles.actions}>
          {onRetry && (
            <Pressable style={styles.actionBtn} onPress={onRetry}>
              <Text style={styles.actionText}>Poskusi znova</Text>
            </Pressable>
          )}
          {onDismiss && (
            <Pressable style={styles.dismissBtn} onPress={onDismiss}>
              <Text style={styles.dismissText}>Zapri</Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginHorizontal: LifeOSSpacing.xl,
    marginTop: LifeOSSpacing.md,
    padding: LifeOSSpacing.md,
    backgroundColor: LifeOSColors.surfaceElevated,
    borderLeftWidth: 3,
    borderLeftColor: LifeOSColors.accent,
    borderRadius: LifeOSRadius.sm,
  },
  message: {
    color: LifeOSColors.textPrimary,
    fontSize: 13,
    lineHeight: 18,
  },
  actions: {
    flexDirection: 'row',
    gap: LifeOSSpacing.sm,
    marginTop: LifeOSSpacing.sm,
  },
  actionBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: LifeOSRadius.sm,
    backgroundColor: LifeOSColors.accent,
  },
  actionText: {
    color: LifeOSColors.accentText,
    fontSize: 12,
    fontWeight: '600',
  },
  dismissBtn: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: LifeOSRadius.sm,
    borderWidth: 1,
    borderColor: LifeOSColors.borderStrong,
  },
  dismissText: {
    color: LifeOSColors.textSecondary,
    fontSize: 12,
    fontWeight: '500',
  },
});
