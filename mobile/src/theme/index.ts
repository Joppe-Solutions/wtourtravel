export { colors, palette, type AppColor } from './colors';
export { spacing, radii, shadows, type Spacing, type Radii } from './spacing';
export { typography, fontFamily, type TypographyVariant } from './typography';
export { BrandProvider } from './BrandProvider';
export { useBrandColors, useBrandMeta, useBrandStore } from './brandStore';

export const theme = {
  hitSlopDefault: { top: 8, bottom: 8, left: 8, right: 8 },
  pressableOpacity: 0.72,
  /** Altura padrão de botões e inputs no frontend */
  controlHeight: 44,
  controlHeightSm: 42,
} as const;
