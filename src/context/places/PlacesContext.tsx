import AsyncStorage from '@react-native-async-storage/async-storage';
import React, {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

import type { Place, PlacesContextData, Result } from '../types';

const RECENTS_KEY = '@safereport:directions:recent_places_v1';
const RECENTS_LIMIT = 15;

const PlacesContext = createContext<PlacesContextData | null>(null);

function isValidPlace(p: any): p is Place {
  return (
    p &&
    typeof p === 'object' &&
    typeof p.id === 'string' &&
    p.id.length > 0 &&
    typeof p.address === 'string' &&
    typeof p.description === 'string' &&
    typeof p.latitude === 'number' &&
    typeof p.longitude === 'number' &&
    (p.timestamp === undefined || typeof p.timestamp === 'number')
  );
}

function addRecentSafe(list: Place[], p: Place, limit = RECENTS_LIMIT): Place[] {
  const filtered = list.filter(x => x.id !== p.id);
  const stamped: Place = { ...p, timestamp: Date.now() };
  return [stamped, ...filtered].slice(0, limit);
}

export const PlacesProvider = ({ children }: { children: ReactNode }) => {
  const [selectedOrigin, setSelectedOrigin] = useState<Place | null>(null);
  const [selectedDestination, setSelectedDestination] = useState<Place | null>(null);
  const [recents, setRecents] = useState<Place[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const mutatedRef = useRef(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(RECENTS_KEY);
        if (!raw) return;

        const parsed: unknown = JSON.parse(raw);
        if (!Array.isArray(parsed)) {
          await AsyncStorage.removeItem(RECENTS_KEY);
          return;
        }

        const valid = parsed.filter(isValidPlace);
        setRecents(prev => (mutatedRef.current ? prev : valid));

        if (valid.length !== parsed.length) {
          try {
            await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(valid));
          } catch {}
        }
      } catch (err) {
        if (__DEV__) console.error('Erro ao carregar locais recentes:', err);
        try {
          await AsyncStorage.removeItem(RECENTS_KEY);
        } catch {}
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  const setOrigin = useCallback((p: Place | null) => {
    setSelectedOrigin(p);
  }, []);

  const setDestination = useCallback((p: Place | null) => {
    setSelectedDestination(p);
  }, []);

  const addRecent = useCallback(
    async (p: Place): Promise<Result<'PERSISTENCE'>> => {
      if (!isValidPlace(p)) {
        return {
          ok: false,
          code: 'PERSISTENCE',
          message: 'O local fornecido é inválido para salvar como recente.',
        };
      }

      const prev = recents;
      const next = addRecentSafe(prev, p);
      mutatedRef.current = true;
      setRecents(next);

      try {
        await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(next));
        return { ok: true };
      } catch (err) {
        if (__DEV__) console.error('Erro ao persistir locais recentes:', err);
        setRecents(prev);
        return {
          ok: false,
          code: 'PERSISTENCE',
          message: 'Não foi possível salvar os recentes no dispositivo.',
        };
      }
    },
    [recents],
  );

  const removeRecent = useCallback(
    async (id: string): Promise<Result<'PERSISTENCE'>> => {
      const prev = recents;
      const next = prev.filter(x => x.id !== id);
      mutatedRef.current = true;
      setRecents(next);

      try {
        await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(next));
        return { ok: true };
      } catch (err) {
        if (__DEV__) console.error('Erro ao remover recente:', err);
        setRecents(prev);
        return {
          ok: false,
          code: 'PERSISTENCE',
          message: 'Não foi possível remover o item recente no dispositivo.',
        };
      }
    },
    [recents],
  );

  const clearRecents = useCallback(async (): Promise<Result<'PERSISTENCE'>> => {
    const prev = recents;
    mutatedRef.current = true;
    setRecents([]);
    try {
      await AsyncStorage.removeItem(RECENTS_KEY);
      return { ok: true };
    } catch (err) {
      if (__DEV__) console.error('Erro ao limpar recentes:', err);
      setRecents(prev);
      return {
        ok: false,
        code: 'PERSISTENCE',
        message: 'Não foi possível limpar os recentes do dispositivo.',
      };
    }
  }, [recents]);

  const value = useMemo<PlacesContextData>(
    () => ({
      selectedOrigin,
      selectedDestination,
      recents,
      hydrated,
      setOrigin,
      setDestination,
      addRecent,
      removeRecent,
      clearRecents,
    }),
    [
      selectedOrigin,
      selectedDestination,
      recents,
      hydrated,
      setOrigin,
      setDestination,
      addRecent,
      removeRecent,
      clearRecents,
    ],
  );

  return <PlacesContext.Provider value={value}>{children}</PlacesContext.Provider>;
};

export function usePlacesContext() {
  const ctx = useContext(PlacesContext);
  if (!ctx) throw new Error('usePlacesContext deve ser usado dentro de um PlacesProvider.');
  return ctx;
}
