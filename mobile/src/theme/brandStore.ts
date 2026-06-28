import { create } from 'zustand';

import { companySettingsApi } from '@/services/api/company-settings-service';
import { resolveMediaUrl } from '@/services/api/mediaUrl';
import { palette } from '@/theme/colors';
import type { CompanySettings } from '@/types/company-settings';
import { buildPrimaryPalette, parseHexColor } from '@/utils/brand-colors';

export type BrandColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  border: string;
  primary: string;
  primaryStrong: string;
  primarySoft: string;
  secondary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  onPrimary: string;
};

const defaultBrand: BrandColors = {
  background: palette.bgPage,
  surface: palette.bgSurface,
  surfaceMuted: palette.bgMuted,
  border: palette.borderLight,
  primary: palette.primary,
  primaryStrong: palette.primaryHover,
  primarySoft: palette.primaryLight,
  secondary: palette.secondary,
  textPrimary: palette.textPrimary,
  textSecondary: palette.textSecondary,
  textMuted: palette.textMuted,
  onPrimary: palette.textInverse,
};

type BrandState = {
  colors: BrandColors;
  logoUrl: string | null;
  companyName: string | null;
  supportEmail: string | null;
  supportPhone: string | null;
  loading: boolean;
  loaded: boolean;
  applySettings: (settings: CompanySettings | null) => void;
  loadBranding: () => Promise<void>;
};

const buildBrandFromSettings = (settings: CompanySettings | null): BrandColors => {
  const primary = settings?.primary_color?.trim() ?? '';
  const secondary = settings?.secondary_color?.trim() ?? '';

  const next = { ...defaultBrand };

  if (primary && parseHexColor(primary)) {
    const paletteFromPrimary = buildPrimaryPalette(primary);
    next.primary = paletteFromPrimary.primary;
    next.primaryStrong = paletteFromPrimary.primaryStrong;
    next.primarySoft = paletteFromPrimary.primarySoft;
  }

  if (secondary && parseHexColor(secondary)) {
    next.secondary = secondary;
  }

  return next;
};

export const useBrandStore = create<BrandState>((set, get) => ({
  colors: defaultBrand,
  logoUrl: null,
  companyName: null,
  supportEmail: null,
  supportPhone: null,
  loading: false,
  loaded: false,

  applySettings: (settings) => {
    set({
      colors: buildBrandFromSettings(settings),
      logoUrl: resolveMediaUrl(settings?.logo_url) ?? null,
      companyName: settings?.company_name?.trim() || null,
      supportEmail: settings?.email?.trim() || null,
      supportPhone: settings?.phone?.trim() || null,
      loaded: true,
    });
  },

  loadBranding: async () => {
    if (get().loading) return;
    set({ loading: true });
    try {
      const settings = await companySettingsApi.get();
      get().applySettings(settings);
    } catch {
      get().applySettings(null);
    } finally {
      set({ loading: false });
    }
  },
}));

export const useBrandColors = (): BrandColors => useBrandStore((state) => state.colors);

export const useBrandMeta = () =>
  useBrandStore((state) => ({
    logoUrl: state.logoUrl,
    companyName: state.companyName,
    supportEmail: state.supportEmail,
    supportPhone: state.supportPhone,
    loading: state.loading,
    loaded: state.loaded,
  }));
