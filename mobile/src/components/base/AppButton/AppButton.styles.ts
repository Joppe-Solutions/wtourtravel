import { StyleSheet, ViewStyle, TextStyle } from 'react-native';

import type { BrandColors } from '@/theme/brandStore';
import { colors as staticColors, radii, shadows, spacing, theme, typography } from '@theme';

import { AppButtonSize, AppButtonVariant } from './AppButton.types';

const sizeMap: Record<
  AppButtonSize,
  { minHeight: number; paddingHorizontal: number; gap: number; fontSize: number }
> = {
  sm: { minHeight: theme.controlHeightSm, paddingHorizontal: 14, gap: spacing.btnGap, fontSize: 14.4 },
  md: { minHeight: theme.controlHeight, paddingHorizontal: 18, gap: spacing.btnGap, fontSize: 18 },
  lg: { minHeight: theme.controlHeight, paddingHorizontal: 18, gap: spacing.btnGap, fontSize: 18 },
};

type VariantTokens = {
  container: ViewStyle;
  containerPressed: ViewStyle;
  containerDisabled: ViewStyle;
  label: TextStyle;
  labelDisabled: TextStyle;
};

const buildVariantMap = (brand: BrandColors): Record<AppButtonVariant, VariantTokens> => ({
  primary: {
    container: {
      backgroundColor: brand.primary,
      borderColor: 'transparent',
      ...shadows.sm,
    },
    containerPressed: { backgroundColor: brand.primaryStrong },
    containerDisabled: { backgroundColor: brand.primarySoft, opacity: 0.6 },
    label: { color: brand.onPrimary },
    labelDisabled: { color: brand.textMuted },
  },
  secondary: {
    container: {
      backgroundColor: brand.surface,
      borderColor: staticColors.borderStrong,
      borderWidth: 1,
    },
    containerPressed: { backgroundColor: brand.surfaceMuted },
    containerDisabled: {
      backgroundColor: brand.surfaceMuted,
      borderColor: brand.border,
      opacity: 0.6,
    },
    label: { color: brand.textPrimary },
    labelDisabled: { color: brand.textMuted },
  },
  tertiary: {
    container: {
      backgroundColor: staticColors.accent,
      borderColor: 'transparent',
    },
    containerPressed: { backgroundColor: staticColors.accentStrong },
    containerDisabled: { backgroundColor: staticColors.accentSoft, opacity: 0.6 },
    label: { color: brand.textPrimary },
    labelDisabled: { color: brand.textMuted },
  },
  destructive: {
    container: {
      backgroundColor: staticColors.danger,
      borderColor: 'transparent',
    },
    containerPressed: { backgroundColor: '#b91c1c' },
    containerDisabled: { backgroundColor: staticColors.dangerSoft, opacity: 0.6 },
    label: { color: brand.onPrimary },
    labelDisabled: { color: brand.textMuted },
  },
  ghost: {
    container: {
      backgroundColor: 'transparent',
      borderColor: 'transparent',
    },
    containerPressed: { backgroundColor: brand.surfaceMuted },
    containerDisabled: { backgroundColor: 'transparent', opacity: 0.6 },
    label: { color: brand.primary },
    labelDisabled: { color: brand.textMuted },
  },
});

export const getButtonStyles = (
  variant: AppButtonVariant,
  size: AppButtonSize,
  brand: BrandColors,
) => {
  const v = buildVariantMap(brand)[variant];
  const s = sizeMap[size];

  return StyleSheet.create({
    container: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: s.minHeight,
      paddingHorizontal: s.paddingHorizontal,
      borderRadius: radii.md,
      borderWidth: 1,
      ...v.container,
    },
    containerPressed: v.containerPressed,
    containerDisabled: v.containerDisabled,
    label: {
      ...typography.button,
      fontSize: s.fontSize,
      ...v.label,
    },
    labelDisabled: v.labelDisabled,
    gap: { width: s.gap, height: s.gap },
  });
};
