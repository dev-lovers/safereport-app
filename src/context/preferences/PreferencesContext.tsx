import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { AppTheme, PreferencesContextData } from '../types';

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
        console.error('Erro ao carregar preferências:', err);
      }
    })();
  }, []);

  const toggleTheme = useCallback(async () => {
    const newTheme: AppTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    try {
      await AsyncStorage.setItem('theme', newTheme);
    } catch (err) {
      console.error('Erro ao persistir tema:', err);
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
