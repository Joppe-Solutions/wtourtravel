import React, { memo } from 'react';
import { StyleSheet, View, ViewProps } from 'react-native';

import { colors, radii, shadows, spacing } from '@theme';

export type AppCardVariant = 'elevated' | 'outlined' | 'flat';

export type AppCardProps = ViewProps & {
  variant?: AppCardVariant;
  padding?: keyof typeof spacing | 'card';
  radius?: keyof typeof radii;
};

/** Espelha `.entity-card` e `.login-card` do frontend */
const AppCardComponent: React.FC<AppCardProps> = ({
  variant = 'outlined',
  padding = 'card',
  radius = 'lg',
  style,
  children,
  ...rest
}) => {
  const paddingValue = padding === 'card' ? spacing.cardPadding : spacing[padding];

  return (
    <View
      {...rest}
      style={[
        styles.base,
        {
          padding: paddingValue,
          borderRadius: radii[radius],
        },
        variant === 'elevated' && styles.elevated,
        variant === 'outlined' && styles.outlined,
        variant === 'flat' && styles.flat,
        style,
      ]}
    >
      {children}
    </View>
  );
};

const styles = StyleSheet.create({
  base: {
    backgroundColor: colors.surface,
    gap: spacing.md,
  },
  elevated: {
    ...shadows.md,
    borderWidth: 0,
  },
  outlined: {
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  flat: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 0,
  },
});

export const AppCard = memo(AppCardComponent);
