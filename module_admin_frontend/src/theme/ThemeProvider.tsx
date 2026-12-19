import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  DEFAULT_THEME,
  THEMES,
  findTheme,
  onColor,
  shade,
  type ThemeDef,
} from './themes';

const THEME_KEY = 'admin-theme';
const ACCENT_KEY = 'admin-accent';

interface ThemeContextValue {
  theme: string;
  themeDef: ThemeDef;
  themes: ThemeDef[];
  setTheme: (id: string) => void;
  accent: string | null;
  setAccent: (hex: string | null) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

function readStoredTheme(): string {
  try {
    const stored = localStorage.getItem(THEME_KEY);
    if (stored && THEMES.some((theme) => theme.id === stored)) return stored;
  } catch {
    /* ignore */
  }
  return DEFAULT_THEME;
}

function readStoredAccent(): string | null {
  try {
    return localStorage.getItem(ACCENT_KEY);
  } catch {
    return null;
  }
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<string>(readStoredTheme);
  const [accent, setAccentState] = useState<string | null>(readStoredAccent);

  // Aplica el tema (atributo + color-scheme) y lo persiste.
  useEffect(() => {
    const def = findTheme(theme);
    const root = document.documentElement;
    root.setAttribute('data-theme', def.id);
    root.style.colorScheme = def.mode;
    try {
      localStorage.setItem(THEME_KEY, def.id);
    } catch {
      /* ignore */
    }
  }, [theme]);

  // Aplica (o limpia) el acento personalizado.
  useEffect(() => {
    const root = document.documentElement;
    if (!accent) {
      root.style.removeProperty('--accent');
      root.style.removeProperty('--primary');
      root.style.removeProperty('--accent-hover');
      root.style.removeProperty('--on-accent');
      try {
        localStorage.removeItem(ACCENT_KEY);
      } catch {
        /* ignore */
      }
      return;
    }
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--primary', accent);
    root.style.setProperty('--accent-hover', shade(accent, -0.15));
    root.style.setProperty('--on-accent', onColor(accent));
    try {
      localStorage.setItem(ACCENT_KEY, accent);
    } catch {
      /* ignore */
    }
  }, [accent]);

  const setTheme = useCallback((id: string) => {
    setThemeState(findTheme(id).id);
  }, []);

  const setAccent = useCallback((hex: string | null) => {
    setAccentState(hex);
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      theme,
      themeDef: findTheme(theme),
      themes: THEMES,
      setTheme,
      accent,
      setAccent,
    }),
    [theme, accent, setTheme, setAccent],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) throw new Error('useTheme debe usarse dentro de <ThemeProvider>');
  return context;
}
