import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';

import { AppText } from '@/components/base';
import { colors, radii, spacing } from '@theme';

type Props = {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  style?: ViewStyle;
};

export const EmptyState: React.FC<Props> = ({ title, description, icon, action, style }) => {
  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconBadge}>{icon ?? <View style={styles.placeholderDot} />}</View>
      <AppText variant="titleMd" align="center">
        {title}
      </AppText>
      {description ? (
        <AppText variant="bodyMd" color="textSecondary" align="center">
          {description}
        </AppText>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
    gap: spacing.sm,
  },
  iconBadge: {
    width: 72,
    height: 72,
    borderRadius: radii.pill,
    backgroundColor: colors.surfaceMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  placeholderDot: {
    width: 28,
    height: 28,
    borderRadius: radii.pill,
    backgroundColor: colors.border,
  },
  action: {
    marginTop: spacing.lg,
  },
});
