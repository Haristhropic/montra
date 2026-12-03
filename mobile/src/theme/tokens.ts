export type ThemeMode = 'light' | 'dark';

export interface ThemePalette {
  primary: string;
  primaryHover: string;
  primaryContrast: string;
  secondary: string;
  bg: string;
  surface: string;
  surfaceSubtle: string;
  text: string;
  textMuted: string;
  textSubtle: string;
  border: string;
  borderStrong: string;
  positive: string;
  positiveBg: string;
  positiveText: string;
  negative: string;
  negativeBg: string;
  negativeText: string;
  warning: string;
  warningBg: string;
  warningText: string;
  transfer: string;
  transferBg: string;
}

export const LIGHT_PALETTE: ThemePalette = {
  primary: '#173B2F',       // Forest Green (PRD 10.2)
  primaryHover: '#1E4C3D',
  primaryContrast: '#FFFFFF',
  secondary: '#E9EFE8',     // Soft Sage
  bg: '#F7F7F2',            // Warm Ivory
  surface: '#FFFFFF',
  surfaceSubtle: '#F1F4EF',
  text: '#252A27',          // Charcoal
  textMuted: '#5F6862',
  textSubtle: '#88918B',
  border: '#E2E6DF',
  borderStrong: '#CFD6CC',
  positive: '#6A9B78',      // Muted Green
  positiveBg: '#EBF3ED',
  positiveText: '#2E5D3D',
  negative: '#D9826B',      // Muted Coral
  negativeBg: '#FBEEEA',
  negativeText: '#9C4630',
  warning: '#C9913B',
  warningBg: '#FAF3E5',
  warningText: '#855814',
  transfer: '#4D6B7A',
  transferBg: '#EAF0F3',
};

export const DARK_PALETTE: ThemePalette = {
  primary: '#3D7A62',
  primaryHover: '#4A8F74',
  primaryContrast: '#FFFFFF',
  secondary: '#1E2E27',
  bg: '#111614',
  surface: '#181F1C',
  surfaceSubtle: '#202925',
  text: '#EDF1EE',
  textMuted: '#A4B0A8',
  textSubtle: '#748078',
  border: '#28332E',
  borderStrong: '#37453F',
  positive: '#74AD84',
  positiveBg: 'rgba(106, 155, 120, 0.16)',
  positiveText: '#92C8A1',
  negative: '#E08E79',
  negativeBg: 'rgba(217, 130, 107, 0.16)',
  negativeText: '#F0AA97',
  warning: '#DDA753',
  warningBg: 'rgba(201, 145, 59, 0.16)',
  warningText: '#ECC078',
  transfer: '#79A0B3',
  transferBg: 'rgba(77, 107, 122, 0.2)',
};

export const getPalette = (mode: ThemeMode): ThemePalette =>
  mode === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
