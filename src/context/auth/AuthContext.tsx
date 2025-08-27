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

import { AuthContextData, User } from '../types';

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
          setAuthToken(storedToken);
          setUser(JSON.parse(storedUser));
          setIsAuthenticated(true);
        }
      } catch (err) {
        console.error('Erro ao carregar autenticação persistida:', err);
      } finally {
        setLoading(false);
      }
    };
    loadStoredAuth();
  }, []);

  const signIn = useCallback(async (token: string, userData: User) => {
    setAuthToken(token);
    setUser(userData);
    setIsAuthenticated(true);
    try {
      await Promise.all([
        AsyncStorage.setItem('authToken', token),
        AsyncStorage.setItem('user', JSON.stringify(userData)),
      ]);
    } catch (err) {
      console.error('Erro ao persistir dados de autenticação:', err);
    }
  }, []);

  const signOut = useCallback(async () => {
    setAuthToken(null);
    setUser(null);
    setIsAuthenticated(false);
    try {
      await Promise.all([AsyncStorage.removeItem('authToken'), AsyncStorage.removeItem('user')]);
    } catch (err) {
      console.error('Erro ao limpar dados de autenticação:', err);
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
