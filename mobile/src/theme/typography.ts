import { TextStyle } from 'react-native';

import { palette } from './colors';

/**
 * Tipografia alinhada ao admin web (Inter corpo + Manrope títulos).
 */
export const fontFamily = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  headingMedium: 'Manrope_600SemiBold',
  headingBold: 'Manrope_700Bold',
  headingExtraBold: 'Manrope_800ExtraBold',
} as const;

export const typography: Record<
  | 'displayLg'
  | 'displayMd'
  | 'titleLg'
  | 'titleMd'
  | 'titleSm'
  | 'bodyLg'
  | 'bodyMd'
  | 'bodySm'
  | 'label'
  | 'overline'
  | 'button'
  | 'mono',
  TextStyle
> = {
  displayLg: {
    fontFamily: fontFamily.headingExtraBold,
    fontSize: 32,
    lineHeight: 38,
    fontWeight: '800',
    color: palette.textPrimary,
  },
  displayMd: {
    fontFamily: fontFamily.headingBold,
    fontSize: 28,
    lineHeight: 34,
    fontWeight: '700',
    color: palette.textPrimary,
  },
  titleLg: {
    fontFamily: fontFamily.headingBold,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '700',
    color: palette.textPrimary,
  },
  titleMd: {
    fontFamily: fontFamily.headingBold,
    fontSize: 18,
    lineHeight: 24,
    fontWeight: '700',
    color: palette.textPrimary,
  },
  titleSm: {
    fontFamily: fontFamily.headingMedium,
    fontSize: 17.6,
    lineHeight: 21,
    fontWeight: '600',
    color: palette.textPrimary,
  },
  bodyLg: {
    fontFamily: fontFamily.regular,
    fontSize: 16,
    lineHeight: 24,
    fontWeight: '400',
    color: palette.textSecondary,
  },
  bodyMd: {
    fontFamily: fontFamily.regular,
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '400',
    color: palette.textSecondary,
  },
  bodySm: {
    fontFamily: fontFamily.regular,
    fontSize: 13.6,
    lineHeight: 19,
    fontWeight: '400',
    color: palette.textSecondary,
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '600',
    color: palette.textPrimary,
  },
  overline: {
    fontFamily: fontFamily.semibold,
    fontSize: 12.8,
    lineHeight: 16,
    fontWeight: '600',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    color: palette.textMuted,
  },
  button: {
    fontFamily: fontFamily.semibold,
    fontSize: 18,
    lineHeight: 22,
    fontWeight: '600',
  },
  mono: {
    fontFamily: fontFamily.medium,
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
};

export type TypographyVariant = keyof typeof typography;
