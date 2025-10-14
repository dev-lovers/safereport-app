import AsyncStorage from '@react-native-async-storage/async-storage';
import { type AppTheme, PreferencesContextData, type Result } from '@types';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const PreferencesContext = createContext<PreferencesContextData | null>(null);

export const PreferencesProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<AppTheme>('light');

  useEffect(() => {
    (async () => {
      try {
        const storedTheme = await AsyncStorage.getItem('theme');
        if (storedTheme === 'dark' || storedTheme === 'light') {
          setTheme(storedTheme as AppTheme);
        }
      } catch (err) {
        if (__DEV__) console.error('Erro ao carregar preferências:', err);
      }
    })();
  }, []);

  const toggleTheme = useCallback(async (): Promise<Result<'PERSISTENCE'>> => {
    const next: AppTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(next);
    try {
      await AsyncStorage.setItem('theme', next);
      return { ok: true };
    } catch (err) {
      if (__DEV__) console.error('Erro ao persistir tema:', err);

      return {
        ok: false,
        code: 'PERSISTENCE',
        message: 'Não foi possível salvar a preferência de tema.',
      };
    }
  }, [theme]);

  const value = useMemo<PreferencesContextData>(
    () => ({ theme, toggleTheme }),
    [theme, toggleTheme],
  );
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
};

export function usePreferencesContext() {
  const ctx = useContext(PreferencesContext);
  if (!ctx)
    throw new Error('usePreferencesContext deve ser usado dentro de um PreferencesProvider.');
  return ctx;
}
