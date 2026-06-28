export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export function parseHexColor(value: string): RgbColor | null {
  const normalized = value.trim().replace(/^#/, '');
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return null;

  return {
    r: Number.parseInt(normalized.slice(0, 2), 16),
    g: Number.parseInt(normalized.slice(2, 4), 16),
    b: Number.parseInt(normalized.slice(4, 6), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  return `#${[r, g, b]
    .map((channel) => Math.max(0, Math.min(255, Math.round(channel))).toString(16).padStart(2, '0'))
    .join('')}`;
}

function mixRgb(base: RgbColor, target: RgbColor, amount: number): RgbColor {
  const ratio = Math.max(0, Math.min(1, amount));
  return {
    r: base.r + (target.r - base.r) * ratio,
    g: base.g + (target.g - base.g) * ratio,
    b: base.b + (target.b - base.b) * ratio,
  };
}

export function lightenHex(hex: string, amount: number): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return hex;
  return rgbToHex(mixRgb(rgb, { r: 255, g: 255, b: 255 }, amount));
}

export function darkenHex(hex: string, amount: number): string {
  const rgb = parseHexColor(hex);
  if (!rgb) return hex;
  return rgbToHex(mixRgb(rgb, { r: 0, g: 0, b: 0 }, amount));
}

export function buildPrimaryPalette(primaryHex: string) {
  return {
    primary: primaryHex,
    primaryStrong: darkenHex(primaryHex, 0.14),
    primarySoft: lightenHex(primaryHex, 0.88),
  };
}
