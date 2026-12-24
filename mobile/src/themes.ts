import { Animated } from 'react-native';

/**
 * Theme Configuration - 4 Layer Architecture for Noqoosh
 * Each of the 6 themes defines:
 * 1. Atmosphere & Canvas (background + particle effects)
 * 2. Surface & Glass (cards, blur, borders)
 * 3. Data Palette (transaction colors - category/expense)
 * 4. Motion & Haptics (animations, haptics)
 */

export type ThemeId = 'forest' | 'desert' | 'ocean' | 'teal' | 'galaxy' | 'night';

export interface ThemeConfig {
  id: ThemeId;
  nameAr: string;
  subtitleAr: string;
  // Layer 1: Atmosphere & Canvas
  atmosphere: {
    bgPrimary: string;
    bgSecondary: string;
    particleType: 'leaves' | 'sand' | 'bubbles' | 'waves' | 'stars' | 'rain';
    density: number;
    speed: number;
    opacity: number;
    hapticStyle: 'light' | 'soft' | 'medium';
  };
  // Layer 2: Surface & Glass
  surface: {
    card: string;
    blur: number;
    borderGlow: string;
    accent: string;
    accentSoft: string;
  };
  // Layer 3: Data Palette
  data: {
    // Category colors (مداخيل - income)
    income: {
      primary: string;
      secondary: string;
    };
    // Expense colors (مصروفات - expenses)
    expenses: {
      primary: string;
      secondary: string;
      warning: string;
      critical: string;
    };
    chartPalette: [string, string, string, string];
  };
  // Layer 4: Motion & Haptics
  motion: {
    pulseOnInteraction: boolean;
    autoReduceMotion: boolean;
    darkModeVariation: boolean;
  };
  // Light/Dark variants
  light: {
    contrast: number;
    warmth: number;
  };
  dark: {
    contrast: number;
    warmth: number;
    readabilityProtection: number;
  };
}

export const LIVE_THEMES: Record<ThemeId, ThemeConfig> = {
  forest: {
    id: 'forest',
    nameAr: 'الغابة',
    subtitleAr: 'هدوء الطبيعة وأوراق تتساقط بلطف',
    atmosphere: {
      bgPrimary: '#13221C',
      bgSecondary: '#1A2E26',
      particleType: 'leaves',
      density: 28,
      speed: 0.6,
      opacity: 0.22,
      hapticStyle: 'soft',
    },
    surface: {
      card: 'rgba(28, 48, 40, 0.78)',
      blur: 12,
      borderGlow: 'rgba(110, 231, 183, 0.16)',
      accent: '#228B63',
      accentSoft: 'rgba(34, 139, 99, 0.22)',
    },
    data: {
      income: {
        primary: '#34D399', // emerald-400
        secondary: '#10B981', // emerald-500
      },
      expenses: {
        primary: '#EF4444', // red-500
        secondary: '#F87171', // red-400
        warning: '#F59E0B', // amber-500
        critical: '#DC2626', // red-600
      },
      chartPalette: ['#34D399', '#10B981', '#FBBF24', '#6EE7B7'],
    },
    motion: {
      pulseOnInteraction: true,
      autoReduceMotion: true,
      darkModeVariation: false,
    },
    light: {
      contrast: 1.1,
      warmth: 0.8,
    },
    dark: {
      contrast: 0.95,
      warmth: 0.7,
      readabilityProtection: 0.85,
    },
  },
  desert: {
    id: 'desert',
    nameAr: 'الصحراء',
    subtitleAr: 'دفء الكثبان ونسيم الرمال الذهبية',
    atmosphere: {
      bgPrimary: '#241B11',
      bgSecondary: '#312517',
      particleType: 'sand',
      density: 35,
      speed: 1.1,
      opacity: 0.25,
      hapticStyle: 'light',
    },
    surface: {
      card: 'rgba(49, 37, 23, 0.80)',
      blur: 10,
      borderGlow: 'rgba(251, 191, 36, 0.18)',
      accent: '#C49A45',
      accentSoft: 'rgba(196, 154, 69, 0.22)',
    },
    data: {
      income: {
        primary: '#F59E0B', // amber-500
        secondary: '#D97706', // amber-600
      },
      expenses: {
        primary: '#EA580C', // orange-600
        secondary: '#FCD34D', // amber-300
        warning: '#FBBF24', // amber-400
        critical: '#C2410C', // orange-700
      },
      chartPalette: ['#F59E0B', '#D97706', '#EA580C', '#FCD34D'],
    },
    motion: {
      pulseOnInteraction: true,
      autoReduceMotion: true,
      darkModeVariation: false,
    },
    light: {
      contrast: 1.15,
      warmth: 1.2,
    },
    dark: {
      contrast: 0.9,
      warmth: 1.0,
      readabilityProtection: 0.88,
    },
  },
  ocean: {
    id: 'ocean',
    nameAr: 'المحيط',
    subtitleAr: 'صفاء الأعماق وفقاعات هادئة',
    atmosphere: {
      bgPrimary: '#0F192E',
      bgSecondary: '#162442',
      particleType: 'bubbles',
      density: 26,
      speed: 0.7,
      opacity: 0.20,
      hapticStyle: 'soft',
    },
    surface: {
      card: 'rgba(22, 36, 66, 0.78)',
      blur: 14,
      borderGlow: 'rgba(96, 165, 250, 0.18)',
      accent: '#2D59B8',
      accentSoft: 'rgba(45, 89, 184, 0.24)',
    },
    data: {
      income: {
        primary: '#60A5FA', // blue-400
        secondary: '#3B82F6', // blue-500
      },
      expenses: {
        primary: '#F87171', // red-400
        secondary: '#FBCFE8', // pink-300
        warning: '#FBCFE8', // pink-300
        critical: '#F472D6', // pink-500
      },
      chartPalette: ['#60A5FA', '#3B82F6', '#38BDF8', '#818CF8'],
    },
    motion: {
      pulseOnInteraction: true,
      autoReduceMotion: true,
      darkModeVariation: false,
    },
    light: {
      contrast: 1.05,
      warmth: 0.7,
    },
    dark: {
      contrast: 0.92,
      warmth: 0.65,
      readabilityProtection: 0.82,
    },
  },
  teal: {
    id: 'teal',
    nameAr: 'الساحل',
    subtitleAr: 'أمواج فيروزية متناغمة',
    atmosphere: {
      bgPrimary: '#0C2325',
      bgSecondary: '#123235',
      particleType: 'waves',
      density: 3,
      speed: 0.5,
      opacity: 0.18,
      hapticStyle: 'soft',
    },
    surface: {
      card: 'rgba(18, 50, 53, 0.78)',
      blur: 16,
      borderGlow: 'rgba(45, 212, 191, 0.18)',
      accent: '#158F8A',
      accentSoft: 'rgba(21, 143, 138, 0.24)',
    },
    data: {
      income: {
        primary: '#2DD4BF', // teal-400
        secondary: '#14B8A6', // teal-500
      },
      expenses: {
        primary: '#818CF8', // indigo-400
        secondary: '#6366F1', // indigo-500
        warning: '#A855F7', // purple-500
        critical: '#7C3AED', // violet-600
      },
      chartPalette: ['#2DD4BF', '#14B8A6', '#06B6D4', '#5EEAD4'],
    },
    motion: {
      pulseOnInteraction: true,
      autoReduceMotion: true,
      darkModeVariation: false,
    },
    light: {
      contrast: 1.0,
      warmth: 0.75,
    },
    dark: {
      contrast: 0.93,
      warmth: 0.7,
      readabilityProtection: 0.84,
    },
  },
  galaxy: {
    id: 'galaxy',
    nameAr: 'المجرة',
    subtitleAr: 'سكون الفضاء وتلألؤ النجوم',
    atmosphere: {
      bgPrimary: '#170E24',
      bgSecondary: '#221535',
      particleType: 'stars',
      density: 55,
      speed: 0.4,
      opacity: 0.28,
      hapticStyle: 'light',
    },
    surface: {
      card: 'rgba(34, 21, 53, 0.80)',
      blur: 8,
      borderGlow: 'rgba(192, 132, 252, 0.18)',
      accent: '#823FA6',
      accentSoft: 'rgba(130, 63, 166, 0.24)',
    },
    data: {
      income: {
        primary: '#C084FC', // purple-400
        secondary: '#A855F7', // fuchsia-500
      },
      expenses: {
        primary: '#F472B6', // pink-500
        secondary: '#EC4899', // pink-600
        warning: '#FBBF24', // amber-400
        critical: '#DB2777', // pink-700
      },
      chartPalette: ['#C084FC', '#A855F7', '#F472B6', '#818CF8'],
    },
    motion: {
      pulseOnInteraction: true,
      autoReduceMotion: true,
      darkModeVariation: false,
    },
    light: {
      contrast: 0.98,
      warmth: 0.6,
    },
    dark: {
      contrast: 0.95,
      warmth: 0.55,
      readabilityProtection: 0.8,
    },
  },
  night: {
    id: 'night',
    nameAr: 'الليل الممطر',
    subtitleAr: 'تركيز عميق مع زخات مطر خفيفة',
    atmosphere: {
      bgPrimary: '#121416',
      bgSecondary: '#1B1E21',
      particleType: 'rain',
      density: 45,
      speed: 1.4,
      opacity: 0.18,
      hapticStyle: 'medium',
    },
    surface: {
      card: 'rgba(27, 30, 33, 0.84)',
      blur: 6,
      borderGlow: 'rgba(255, 255, 255, 0.10)',
      accent: '#4B5563',
      accentSoft: 'rgba(75, 85, 99, 0.25)',
    },
    data: {
      income: {
        primary: '#9CA3AF', // gray-400
        secondary: '#6B7280', // gray-500
      },
      expenses: {
        primary: '#6B7280', // gray-500
        secondary: '#4B5563', // gray-600
        warning: '#F59E0B', // amber-500
        critical: '#EF4444', // red-500
      },
      chartPalette: ['#9CA3AF', '#6B7280', '#60A5FA', '#D1D5DB'],
    },
    motion: {
      pulseOnInteraction: false,
      autoReduceMotion: true,
      darkModeVariation: true,
    },
    light: {
      contrast: 1.05,
      warmth: 0.85,
    },
    dark: {
      contrast: 0.92,
      warmth: 0.75,
      readabilityProtection: 0.78,
    },
  },
};

// Legacy palettes for backward compatibility with existing color picker
export const palettes: string[] = [
  '#176d54', // forest
  '#304fa4', // ocean
  '#19918d', // teal
  '#ae8950', // desert
  '#7539a0', // galaxy
  '#202a28', // night
];

// Color utilities
export const getThemeColors = (themeId: ThemeId) => {
  const theme = LIVE_THEMES[themeId];
  return {
    accent: theme.surface.accent,
    surface: theme.surface.card,
    background: theme.atmosphere.bgPrimary,
  };
};

// Haptic interaction handler
export const triggerHaptic = (style: 'light' | 'soft' | 'medium' = 'light') => {
  // Future: integrate with expo-haptics
  if (style === 'soft') {
    // Subtle vibration for UI interactions
  } else if (style === 'medium') {
    // Stronger feedback for important actions
  }
};

// Animation scale based on theme motion settings
export const getAnimationScale = (themeId: ThemeId): number => {
  const theme = LIVE_THEMES[themeId];
  const baseSpeed = theme.atmosphere.speed;
  return theme.motion.pulseOnInteraction ? baseSpeed : 0;
};

// Data reading protection (opacity overlay for balance cards)
export const getReadabilityProtection = (themeId: ThemeId): Animated.Value => {
  const theme = LIVE_THEMES[themeId];
  const opacity = theme.dark?.readabilityProtection || 0.12;
  return new Animated.Value(opacity);
};