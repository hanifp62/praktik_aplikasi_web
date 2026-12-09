import React, { createContext, useContext, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemeMode = 'light' | 'dark';

export interface Palette {
  mode: ThemeMode;
  canvas: string;
  surface: string;
  surfaceSunken: string;
  surfaceForest: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  textForest: string;
  textForestMuted: string;
  borderSubtle: string;
  controlBorder: string;
  brand50: string;
  brand100: string;
  brand600: string;
  brand700: string;
  brand900: string;
  brandInk: string;
  onBrand: string;
  gold: string;
  accentPos: string;
  accentPosInk: string;
  warn50: string;
  warn600: string;
  warn900: string;
  danger50: string;
  danger600: string;
  danger700: string;
  danger900: string;
  community50: string;
  community500: string;
  community900: string;
  statusOpen: string;
  statusLimited: string;
  statusClosed: string;
  statusUnknown: string;
}

export const LIGHT_PALETTE: Palette = {
  mode: 'light',
  canvas: '#F8F9F7',
  surface: '#FFFFFF',
  surfaceSunken: '#F2F4F2',
  surfaceForest: '#14281D',
  textPrimary: '#161D19',
  textSecondary: '#56605A',
  textMuted: '#5E6762',
  textForest: '#F3F5F3',
  textForestMuted: '#CCDAD1',
  borderSubtle: '#DDE3DF',
  controlBorder: '#7B857F',
  brand50: '#ECF5EF',
  brand100: '#E6F3EA',
  brand600: '#2F6B43',
  brand700: '#234F32',
  brand900: '#1E5E35',
  brandInk: '#234F32',
  onBrand: '#FFFFFF',
  gold: '#C8AE6B',
  accentPos: '#E8B04B',
  accentPosInk: '#161D19',
  warn50: '#FBF1DE',
  warn600: '#B7791F',
  warn900: '#7A4E0B',
  danger50: '#FBEDEA',
  danger600: '#A33B2B',
  danger700: '#8E2F22',
  danger900: '#7F281C',
  community50: '#F2F6FC',
  community500: '#5F82B8',
  community900: '#24508C',
  statusOpen: '#2F7A48',
  statusLimited: '#B7791F',
  statusClosed: '#8E2F22',
  statusUnknown: '#808682',
};

export const DARK_AAA_PALETTE: Palette = {
  mode: 'dark',
  canvas: '#0F1311',
  surface: '#181E1B',
  surfaceSunken: '#212925',
  surfaceForest: '#14281D',
  textPrimary: '#F3F5F3',
  textSecondary: '#B7BFB9',
  textMuted: '#9AA39D',
  textForest: '#F3F5F3',
  textForestMuted: '#CCDAD1',
  borderSubtle: '#2C3A31',
  controlBorder: '#909C95',
  brand50: '#16261C',
  brand100: '#1D3828',
  brand600: '#8FD3A0',
  brand700: '#8FD3A0',
  brand900: '#B5E4C1',
  brandInk: '#8FD3A0',
  onBrand: '#0F2418',
  gold: '#C8AE6B',
  accentPos: '#E8B04B',
  accentPosInk: '#161D19',
  warn50: '#2A2112',
  warn600: '#F0C27A',
  warn900: '#F0C27A',
  danger50: '#2B1512',
  danger600: '#C04A33',
  danger700: '#A83A2A',
  danger900: '#F2A597',
  community50: '#18222F',
  community500: '#6F93C9',
  community900: '#9DBBE6',
  statusOpen: '#6FBF84',
  statusLimited: '#F0C27A',
  statusClosed: '#E0806C',
  statusUnknown: '#8A958E',
};

interface ThemeContextValue {
  palette: Palette;
  mode: ThemeMode;
  setMode: (mode: ThemeMode) => void;
  toggleMode: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  palette: LIGHT_PALETTE,
  mode: 'light',
  setMode: () => undefined,
  toggleMode: () => undefined,
});

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useColorScheme();
  const [mode, setMode] = useState<ThemeMode>(system === 'dark' ? 'dark' : 'light');

  const value = useMemo<ThemeContextValue>(
    () => ({
      palette: mode === 'dark' ? DARK_AAA_PALETTE : LIGHT_PALETTE,
      mode,
      setMode,
      toggleMode: () => setMode((prev) => (prev === 'dark' ? 'light' : 'dark')),
    }),
    [mode],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
