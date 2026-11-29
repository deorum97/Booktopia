import { Platform } from 'react-native';

export interface Palette {
  background: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  /** Color de letras e iconos sobre superficies (acento "de texto"). */
  accent: string;
  /** Relleno de botones y chips que llevan letra encima. */
  accentFill: string;
  accentPressed: string;
  /** Letra e iconos encima de `accentFill`. */
  onAccent: string;
  accentSoft: string;
  gold: string;
  danger: string;
  dangerSoft: string;
  /** Fondo oscuro que se pone detrás de los modales. */
  overlay: string;
}

export const lightColors: Palette = {
  background: '#FBF6EE',
  surface: '#FFFFFF',
  surfaceAlt: '#F3EADB',
  border: '#E6D8C4',
  text: '#241C16',
  textMuted: '#7B6A57',
  accent: '#9A4E2C',
  accentFill: '#9A4E2C',
  accentPressed: '#7E3F22',
  onAccent: '#FFFFFF',
  accentSoft: '#F6E3D6',
  gold: '#D79A34',
  danger: '#A92F26',
  dangerSoft: '#F8E2DF',
  overlay: 'rgba(36, 28, 22, 0.45)',
};

export const darkColors: Palette = {
  background: '#171310',
  surface: '#211B16',
  surfaceAlt: '#2C241C',
  border: '#3C3229',
  text: '#F7EEE3',
  textMuted: '#B5A28F',
  accent: '#E5A277',
  accentFill: '#BE6440',
  accentPressed: '#D07C54',
  onAccent: '#1A120D',
  accentSoft: '#3A2A20',
  gold: '#E2B45F',
  danger: '#F09086',
  dangerSoft: '#3A2320',
  overlay: 'rgba(0, 0, 0, 0.62)',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  pill: 999,
} as const;

export const fonts = {
  serif: Platform.select({ ios: 'Georgia', android: 'serif', default: 'Georgia' }) as string,
} as const;

export const shadow = Platform.select({
  ios: {
    shadowColor: '#3B2A1C',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
  },
  android: { elevation: 2 },
  default: {},
}) as object;
