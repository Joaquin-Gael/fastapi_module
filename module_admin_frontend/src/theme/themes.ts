// Metadatos de los temas disponibles (los colores viven en `styles/theme.css`).
// El orden del array define el orden del selector.

export type ThemeMode = 'dark' | 'light';

export interface ThemeDef {
  id: string;
  label: string;
  description: string;
  mode: ThemeMode;
  /** Muestras para la previsualización del selector (bg, card, accent, secondary). */
  swatches: [string, string, string, string];
}

export const THEMES: ThemeDef[] = [
  {
    id: 'dark',
    label: 'Carbón',
    description: 'Oscuro cálido con verde lima',
    mode: 'dark',
    swatches: ['#231f20', '#2c2728', '#d6e681', '#ed254e'],
  },
  {
    id: 'light',
    label: 'Claro',
    description: 'Crema suave con oliva',
    mode: 'light',
    swatches: ['#f7f8f2', '#ffffff', '#58640a', '#a3002a'],
  },
  {
    id: 'midnight',
    label: 'Medianoche',
    description: 'Azul profundo con turquesa',
    mode: 'dark',
    swatches: ['#0f1424', '#161d31', '#5eead4', '#fb7185'],
  },
  {
    id: 'forest',
    label: 'Bosque',
    description: 'Verde oscuro con menta',
    mode: 'dark',
    swatches: ['#12201b', '#18302a', '#86efac', '#fb7185'],
  },
];

export const DEFAULT_THEME = 'dark';

export function findTheme(id: string | null | undefined): ThemeDef {
  return THEMES.find((theme) => theme.id === id) ?? THEMES[0];
}

/* --------------------------- Utilidades de color --------------------------- */

interface Rgb {
  r: number;
  g: number;
  b: number;
}

function clamp(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function hexToRgb(hex: string): Rgb | null {
  const normalized = hex.replace('#', '').trim();
  const full =
    normalized.length === 3
      ? normalized
          .split('')
          .map((char) => char + char)
          .join('')
      : normalized;
  if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

function toHex({ r, g, b }: Rgb): string {
  return `#${[r, g, b].map((channel) => clamp(channel).toString(16).padStart(2, '0')).join('')}`;
}

/** Aclara (amount > 0) u oscurece (amount < 0) un color hex. */
export function shade(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  if (!rgb) return hex;
  const factor = 1 + amount;
  return toHex({ r: rgb.r * factor, g: rgb.g * factor, b: rgb.b * factor });
}

/** Luminancia relativa (0 = negro, 1 = blanco). */
export function luminance(hex: string): number {
  const rgb = hexToRgb(hex);
  if (!rgb) return 0;
  const channel = (value: number) => {
    const v = value / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(rgb.r) + 0.7152 * channel(rgb.g) + 0.0722 * channel(rgb.b);
}

/** Color de texto legible sobre un fondo de acento. */
export function onColor(hex: string): string {
  return luminance(hex) > 0.45 ? '#141112' : '#ffffff';
}
