// src/components/ThemeAnimationProvider.tsx
// Theme configuration and animations for 6 hydrated themes

import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback, useRef } from 'react';
import { Animated, useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const THEME_KEYS = ['forest', 'desert', 'ocean', 'coast', 'galaxy', 'rainy'];
export type ThemeKey = typeof THEME_KEYS[number];

export interface ThemeConfig {
  name: string;
  primary: string;
  secondary: string;
  background: string;
  text: string;
  accent: string;
  type: ThemeKey;
}

export interface ThemeAnimation {
  initial: any;
  animate: any;
  transition: { duration: number; ease: string };
}

const THEME_COLORS: Record<string, Omit<ThemeConfig, 'type'>> = {
  forest: { name: 'الغابة', primary: '#228B22', secondary: '#556B2F', background: '#0a1a0a', text: '#e8f5e9', accent: '#388E3C' },
  desert: { name: 'الصحراء', primary: '#D2691E', secondary: '#CD853F', background: '#f5f0e6', text: '#2c1a0a', accent: '#B8860B' },
  ocean: { name: 'المحيط', primary: '#1E90FF', secondary: '#4682B4', background: '#e6f0ff', text: '#0a1a2c', accent: '#4169E1' },
  coast: { name: 'الساحل', primary: '#20B2AA', secondary: '#5F9EA0', background: '#f0fff0', text: '#1a2c2c', accent: '#008080' },
  galaxy: { name: 'المجرة', primary: '#8A2BE2', secondary: '#9370DB', background: '#0d000f', text: '#f0e6ff', accent: '#9400D3' },
  rainy: { name: 'الليل الممطر', primary: '#4B0082', secondary: '#6A5ACD', background: '#1a1a2a', text: '#e6e6fa', accent: '#8A2BE2' }
};

export const THEME_ANIMATIONS: Record<ThemeKey, ThemeAnimation> = {
  forest: { initial: { scale: 0.95, opacity: 0.9 }, animate: { scale: 1, opacity: 1 }, transition: { duration: 800, ease: 'easeOut' } },
  desert: { initial: { y: 20, opacity: 0.95 }, animate: { y: 0, opacity: 1 }, transition: { duration: 600, ease: 'easeOut' } },
  ocean: { initial: { rotate: -2 }, animate: { rotate: 0 }, transition: { duration: 700, ease: 'easeOut' } },
  coast: { initial: { x: -10 }, animate: { x: 0 }, transition: { duration: 500, ease: 'easeOut' } },
  galaxy: { initial: { opacity: 0.9, scale: 0.9 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 900, ease: 'easeOut' } },
  rainy: { initial: { opacity: 0.85 }, animate: { opacity: 1 }, transition: { duration: 700, ease: 'easeOut' } }
};

export const AVAILABLE_THEMES: ThemeKey[] = ['forest', 'desert', 'ocean', 'coast', 'galaxy', 'rainy'];

export interface ThemeDiagnostics {
  currentTheme: ThemeKey;
  themeName: string;
  isMotionReduced: boolean;
  animationsEnabled: boolean;
  availableThemes: ThemeKey[];
  lastChanged: string | null;
}

interface ThemeContextValue {
  theme: ThemeKey;
  setTheme: (theme: ThemeKey) => Promise<void>;
  themeConfig: ThemeConfig;
  motionReduced: boolean;
  setMotionReduced: (reduced: boolean) => void;
  resetToDefault: () => Promise<void>;
  getThemeDiagnostics: () => Promise<ThemeDiagnostics>;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return context;
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeKey>('forest');
  const [motionReduced, setMotionReducedState] = useState(false);
  const [lastChanged, setLastChanged] = useState<string | null>(null);
  const systemPrefersReducedMotion = useColorScheme() === 'dark';

  // Load settings from storage
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const stored = await AsyncStorage.getItem('nuqosh.theme.settings');
        if (stored) {
          const settings = JSON.parse(stored);
          if (settings.theme) setThemeState(settings.theme);
          if (typeof settings.motionReduced === 'boolean') setMotionReducedState(settings.motionReduced);
        }
        if (systemPrefersReducedMotion && !motionReduced) {
          setMotionReducedState(true);
        }
      } catch (e) {
        // Handle silently
      }
    };
    loadSettings();
  }, [systemPrefersReducedMotion, motionReduced]);

  const setTheme = useCallback(async (newTheme: ThemeKey) => {
    try {
      const settings = { theme: newTheme, motionReduced };
      await AsyncStorage.setItem('nuqosh.theme.settings', JSON.stringify(settings));
      setThemeState(newTheme);
      setLastChanged(new Date().toISOString());
    } catch (e) {
      // Handle silently
    }
  }, [motionReduced]);

  const setMotionReducedHandler = useCallback(async (reduced: boolean) => {
    try {
      setMotionReducedState(reduced);
      const settings = { theme, motionReduced: reduced };
      await AsyncStorage.setItem('nuqosh.theme.settings', JSON.stringify(settings));
    } catch (e) {
      // Handle silently
    }
  }, [theme]);

  const resetToDefault = useCallback(async () => {
    try {
      await AsyncStorage.removeItem('nuqosh.theme.settings');
      setThemeState('forest');
      setMotionReducedState(false);
      setLastChanged(new Date().toISOString());
    } catch (e) {
      // Handle silently
    }
  }, []);

  const getThemeDiagnostics = useCallback(async (): Promise<ThemeDiagnostics> => {
    return {
      currentTheme: theme,
      themeName: THEME_COLORS[theme].name,
      isMotionReduced: motionReduced,
      animationsEnabled: !motionReduced && AVAILABLE_THEMES.includes(theme),
      availableThemes: AVAILABLE_THEMES,
      lastChanged
    };
  }, [theme, motionReduced, lastChanged]);

  const themeConfig: ThemeConfig = {
    ...THEME_COLORS[theme],
    type: theme
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, themeConfig, motionReduced, setMotionReduced: setMotionReducedHandler, resetToDefault, getThemeDiagnostics }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function getThemeConfig(theme: ThemeKey): ThemeConfig {
  return { ...THEME_COLORS[theme], type: theme };
}

export default ThemeContext;