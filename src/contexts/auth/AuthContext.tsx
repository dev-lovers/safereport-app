import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContextData, type Result, User } from '@types';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

const AuthContext = createContext<AuthContextData | null>(null);

export const AuthProvider = ({ children }: { children: ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadStoredAuth = async () => {
      try {
        const [storedToken, storedUser] = await Promise.all([
          AsyncStorage.getItem('authToken'),
          AsyncStorage.getItem('user'),
        ]);
        if (storedToken && storedUser) {
          try {
            const parsed = JSON.parse(storedUser) as User;

            if (parsed && typeof parsed.id === 'string') {
              setAuthToken(storedToken);
              setUser(parsed);
              setIsAuthenticated(true);
            } else {
              await AsyncStorage.multiRemove(['authToken', 'user']);
            }
          } catch (e) {
            if (__DEV__) console.error('Auth: JSON inválido em user:', e);
            await AsyncStorage.multiRemove(['authToken', 'user']);
          }
        }
      } catch (err) {
        if (__DEV__) console.error('Erro ao carregar autenticação persistida:', err);
      } finally {
        setLoading(false);
      }
    };
    loadStoredAuth();
  }, []);

  const signIn = useCallback(
    async (token: string, userData: User): Promise<Result<'INVALID_INPUT' | 'PERSISTENCE'>> => {
      if (!token || !userData?.id) {
        return { ok: false, code: 'INVALID_INPUT', message: 'Credenciais inválidas.' };
      }
      setAuthToken(token);
      setUser(userData);
      setIsAuthenticated(true);
      try {
        await Promise.all([
          AsyncStorage.setItem('authToken', token),
          AsyncStorage.setItem('user', JSON.stringify(userData)),
        ]);
        return { ok: true };
      } catch (err) {
        if (__DEV__) console.error('Erro ao persistir dados de autenticação:', err);
        setAuthToken(null);
        setUser(null);
        setIsAuthenticated(false);
        return {
          ok: false,
          code: 'PERSISTENCE',
          message: 'Falha ao salvar autenticação no dispositivo.',
        };
      }
    },
    [],
  );

  const signOut = useCallback(async (): Promise<Result<'PERSISTENCE'>> => {
    setAuthToken(null);
    setUser(null);
    setIsAuthenticated(false);
    try {
      await Promise.all([AsyncStorage.removeItem('authToken'), AsyncStorage.removeItem('user')]);
      return { ok: true };
    } catch (err) {
      if (__DEV__) console.error('Erro ao limpar dados de autenticação:', err);
      return { ok: false, code: 'PERSISTENCE', message: 'Falha ao limpar dados locais.' };
    }
  }, []);

  const value = useMemo(
    () => ({ user, isAuthenticated, authToken, loading, signIn, signOut }),
    [user, isAuthenticated, authToken, loading, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export function useAuthContext() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuthContext deve ser usado dentro de um AuthProvider.');
  return ctx;
}
