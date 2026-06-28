/** Espaçamento — espelha --space-* do frontend */
export const spacing = {
  none: 0,
  xxs: 2,
  xs: 4, // --space-xs
  sm: 8, // --space-sm
  md: 16, // --space-md
  lg: 24, // --space-lg
  xl: 32, // --space-xl
  xxl: 48,
  xxxl: 64,
  /** Valores auxiliares usados em cards/toolbars do frontend */
  cardPadding: 20,
  toolbarGap: 16,
  formGap: 6,
  btnGap: 8,
} as const;

/** Radius — espelha --radius-* do frontend */
export const radii = {
  none: 0,
  sm: 6, // --radius-sm
  md: 10, // --radius-md
  lg: 16, // --radius-lg
  xl: 20,
  pill: 20, // badges (.badge)
  full: 999,
} as const;

export const shadows = {
  none: {
    shadowColor: 'transparent',
    shadowOpacity: 0,
    shadowOffset: { width: 0, height: 0 },
    shadowRadius: 0,
    elevation: 0,
  },
  sm: {
    shadowColor: 'rgba(31, 38, 135, 0.5)',
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: 'rgba(31, 38, 135, 0.5)',
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 4,
  },
  card: {
    shadowColor: 'rgba(31, 38, 135, 0.5)',
    shadowOpacity: 0.07,
    shadowOffset: { width: 0, height: 8 },
    shadowRadius: 16,
    elevation: 4,
  },
  lg: {
    shadowColor: 'rgba(31, 38, 135, 0.5)',
    shadowOpacity: 0.1,
    shadowOffset: { width: 0, height: 12 },
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export type Spacing = keyof typeof spacing;
export type Radii = keyof typeof radii;
