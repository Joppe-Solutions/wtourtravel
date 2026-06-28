/**
 * Tokens alinhados com worldtourtravel_frontend/src/index.css (:root)
 */
export const palette = {
  primary: '#4f46e5',
  primaryHover: '#4338ca',
  primaryLight: '#e0e7ff',

  secondary: '#312e81',
  accent: '#f59e0b',

  success: '#16a34a',
  warning: '#f59e0b',
  danger: '#dc2626',
  dangerLight: 'rgba(220, 38, 38, 0.12)',
  info: '#0284c7',

  textPrimary: '#0f172a',
  textSecondary: '#475569',
  textMuted: '#94a3b8',
  textInverse: '#ffffff',

  bgPage: '#f0f4f8',
  bgSurface: 'rgba(255, 255, 255, 0.95)',
  bgMuted: '#f1f5f9',

  borderLight: '#e2e8f0',
  borderDefault: '#cbd5e1',

  badgeActiveBg: '#dcfce7',
  badgeActiveText: '#166534',
  badgeInactiveBg: '#f1f5f9',
  badgeInactiveText: '#64748b',

  overlay: 'rgba(15, 23, 42, 0.5)',
} as const;

/** Mapa semântico usado pelos componentes base */
export const colors = {
  background: palette.bgPage,
  surface: palette.bgSurface,
  surfaceMuted: palette.bgMuted,
  border: palette.borderLight,
  borderStrong: palette.borderDefault,

  primary: palette.primary,
  primaryStrong: palette.primaryHover,
  primarySoft: palette.primaryLight,
  onPrimary: palette.textInverse,

  secondary: palette.secondary,
  accent: palette.accent,
  accentStrong: palette.warning,
  accentSoft: '#fef3c7',
  onAccent: palette.textPrimary,

  textPrimary: palette.textPrimary,
  textSecondary: palette.textSecondary,
  textMuted: palette.textMuted,
  textInverse: palette.textInverse,

  success: palette.success,
  successSoft: palette.badgeActiveBg,
  warning: palette.warning,
  warningSoft: '#fef3c7',
  danger: palette.danger,
  dangerSoft: '#fef2f2',
  info: palette.info,

  overlay: palette.overlay,
} as const;

export type AppColor = keyof typeof colors;
