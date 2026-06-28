import React, { memo } from 'react';
import { StyleSheet, Text, TextProps, TextStyle } from 'react-native';

import { colors, typography, TypographyVariant, AppColor } from '@theme';

export type AppTextProps = TextProps & {
  variant?: TypographyVariant;
  color?: AppColor;
  align?: TextStyle['textAlign'];
  weight?: TextStyle['fontWeight'];
  numberOfLines?: number;
};

const AppTextComponent: React.FC<AppTextProps> = ({
  variant = 'bodyMd',
  color = 'textPrimary',
  align,
  weight,
  style,
  children,
  ...rest
}) => {
  const computed: TextStyle = {
    ...typography[variant],
    color: colors[color],
    textAlign: align,
    ...(weight ? { fontWeight: weight } : null),
  };

  return (
    <Text {...rest} allowFontScaling style={StyleSheet.compose(computed, style)}>
      {children}
    </Text>
  );
};

export const AppText = memo(AppTextComponent);
