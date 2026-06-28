import React, { memo } from 'react';
import { ColorValue } from 'react-native';
import { SvgProps } from 'react-native-svg';

import { colors } from '@theme';

export type HeroIconComponent = React.ComponentType<
  SvgProps & { size?: number | string; color?: ColorValue }
>;

export type HeroIconProps = {
  icon: HeroIconComponent;
  size?: number;
  color?: ColorValue;
  strokeWidth?: number;
};

/**
 * Wrapper para ícones Heroicons v2 (react-native-heroicons).
 * Espelha o uso de `react-icons/hi2` no frontend web.
 */
const HeroIconComponent: React.FC<HeroIconProps> = ({
  icon: Icon,
  size = 24,
  color = colors.textMuted,
  strokeWidth = 1.5,
}) => (
  <Icon width={size} height={size} color={color} strokeWidth={strokeWidth} />
);

export const HeroIcon = memo(HeroIconComponent);
