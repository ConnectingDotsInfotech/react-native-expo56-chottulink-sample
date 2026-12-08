import { Platform, useColorScheme } from 'react-native';

export const Colors = {
  light: {
    background: '#F2F2F7',
    card: '#FFFFFF',
    border: '#E5E5EA',
    text: '#111114',
    muted: '#6B6B73',
    primary: '#2F6BFF',
    onPrimary: '#FFFFFF',
    success: '#1E9E5A',
    error: '#D93B3B',
    info: '#2F6BFF',
    code: '#F4F4F7',
  },
  dark: {
    background: '#000000',
    card: '#1C1C1E',
    border: '#2C2C2E',
    text: '#F5F5F7',
    muted: '#9A9AA1',
    primary: '#5B8CFF',
    onPrimary: '#FFFFFF',
    success: '#3CCB7F',
    error: '#FF6B6B',
    info: '#5B8CFF',
    code: '#111113',
  },
} as const;

export type Theme = (typeof Colors)['light' | 'dark'];

export const Spacing = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24 } as const;

export const Radius = { sm: 8, md: 12 } as const;

export const MonoFont = Platform.select({ ios: 'Menlo', default: 'monospace' });

/**
 * Returns the color palette for the current system color scheme.
 *
 * @returns { Theme } Light or dark palette.
 * ----------------------------------------------------------------
 */
export function useTheme(): Theme {
  return useColorScheme() === 'dark' ? Colors.dark : Colors.light;
}
