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
import { Appearance } from 'react-native';

const PreferencesContext = createContext<PreferencesContextData | null>(null);

export const PreferencesProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<AppTheme>(() =>
    Appearance.getColorScheme() === 'dark' ? 'dark' : 'light',
  );
  const [followSystem, setFollowSystem] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const storedTheme = await AsyncStorage.getItem('theme');
        if (storedTheme === 'dark' || storedTheme === 'light') {
          setTheme(storedTheme as AppTheme);
          setFollowSystem(false);
        }
      } catch (e) {
        if (__DEV__) console.error('Erro ao carregar preferências:', e);
      }
    })();
  }, []);

  useEffect(() => {
    if (!followSystem) return;

    const subscription = Appearance.addChangeListener(({ colorScheme }) => {
      setTheme(colorScheme === 'dark' ? 'dark' : 'light');
    });

    return () => {
      if (subscription?.remove) subscription.remove();
    };
  }, [followSystem]);

  const toggleTheme = useCallback(async (): Promise<Result<'PERSISTENCE'>> => {
    const next: AppTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(next);

    setFollowSystem(false);
    try {
      await AsyncStorage.setItem('theme', next);
      return { ok: true };
    } catch (e) {
      if (__DEV__) console.error('Erro ao persistir tema:', e);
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
