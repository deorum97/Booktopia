import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { darkColors, lightColors, type Palette } from '@/constants/theme';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'booktopia:theme';

interface ThemeValue {
  mode: ThemeMode;
  isDark: boolean;
  colors: Palette;
  setMode: (mode: ThemeMode) => void;
  toggle: () => void;
}

const ThemeContext = createContext<ThemeValue | null>(null);

/** Modo claro/oscuro de la app; la elección se guarda en el dispositivo. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>('light');
  const [ready, setReady] = useState(false);

  // Antes de pintar nada leemos la preferencia guardada para no enseñar un destello claro.
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (active && (stored === 'dark' || stored === 'light')) setModeState(stored);
      })
      .catch(() => {
        // Sin almacenamiento nos quedamos con el modo claro.
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const setMode = useCallback((next: ThemeMode) => {
    setModeState(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {
      // Si falla el guardado, el cambio sigue aplicado en esta sesión.
    });
  }, []);

  const value = useMemo<ThemeValue>(() => {
    const isDark = mode === 'dark';
    return {
      mode,
      isDark,
      colors: isDark ? darkColors : lightColors,
      setMode,
      toggle: () => setMode(isDark ? 'light' : 'dark'),
    };
  }, [mode, setMode]);

  if (!ready) return null;

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeValue {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme necesita estar dentro de <ThemeProvider>.');
  return value;
}

/** Colores del modo activo. */
export function useColors(): Palette {
  return useTheme().colors;
}

/** Estilos que dependen de la paleta: `const styles = useStyles(makeStyles);` */
export function useStyles<T>(factory: (colors: Palette) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [colors, factory]);
}
