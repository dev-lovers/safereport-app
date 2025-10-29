import AsyncStorage from '@react-native-async-storage/async-storage';
import { getReverseGeocodeData } from '@services';
import type { ApiError } from '@services/api/http';
import { Place, PlacesContextData, type Result } from '@types';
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

import { useAppContext } from '../app/AppContext';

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
  const seededRef = useRef(false);
  const mountedRef = useRef(true);

  const { userLocation } = useAppContext();

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(RECENTS_KEY);
        if (!raw) {
          setHydrated(true);
          return;
        }

        const parsed: unknown = JSON.parse(raw);

        if (!Array.isArray(parsed)) {
          await AsyncStorage.removeItem(RECENTS_KEY);
          setHydrated(true);
          return;
        }

        const valid = parsed.filter(isValidPlace);

        if (!mutatedRef.current) {
          if (mountedRef.current) {
            setRecents(valid);
          }
        }

        if (valid.length !== parsed.length) {
          try {
            await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(valid));
          } catch {
            /* ignore persist errors silently */
          }
        }
      } catch (e) {
        if (__DEV__) console.error('Erro ao carregar locais recentes:', e);
        try {
          await AsyncStorage.removeItem(RECENTS_KEY);
        } catch {
          /* ignore */
        }
      } finally {
        if (mountedRef.current) {
          setHydrated(true);
        }
      }
    })();
  }, []);

  useEffect(() => {
    if (!userLocation) return;
    if (seededRef.current) return;
    if (selectedOrigin || selectedDestination) return;

    seededRef.current = true;

    const minimal: Place = {
      id: 'user-location',
      address: '',
      description: 'Seu Local',
      latitude: userLocation.latitude,
      longitude: userLocation.longitude,
    };

    if (mountedRef.current) {
      setSelectedOrigin(minimal);
    }

    (async () => {
      try {
        const p = await getReverseGeocodeData(userLocation.latitude, userLocation.longitude);

        if (!mountedRef.current) return;

        setSelectedOrigin((prev: Place | null): Place | null => {
          if (prev?.id !== 'user-location') return prev;
          return {
            ...prev,
            address: p?.address ?? minimal.address,
            description: p?.description ?? minimal.description,
            latitude: p?.latitude ?? minimal.latitude,
            longitude: p?.longitude ?? minimal.longitude,
          };
        });
      } catch (e) {
        const err = e as ApiError;

        if (__DEV__)
          console.warn('Reverse geocode falhou:', {
            message: err.message,
            status: err.status,
            code: err.code,
            endpoint: err.endpoint,
            details: err.details,
          });
      }
    })();
  }, [userLocation, selectedOrigin, selectedDestination]);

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

      if (mountedRef.current) {
        setRecents(next);
      }

      try {
        await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(next));
        return { ok: true };
      } catch (e) {
        if (__DEV__) console.error('Erro ao persistir locais recentes:', e);

        if (mountedRef.current) {
          setRecents(prev);
        }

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

      if (mountedRef.current) {
        setRecents(next);
      }

      try {
        await AsyncStorage.setItem(RECENTS_KEY, JSON.stringify(next));
        return { ok: true };
      } catch (e) {
        if (__DEV__) console.error('Erro ao remover recente:', e);

        if (mountedRef.current) {
          setRecents(prev);
        }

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

    if (mountedRef.current) {
      setRecents([]);
    }

    try {
      await AsyncStorage.removeItem(RECENTS_KEY);
      return { ok: true };
    } catch (e) {
      if (__DEV__) console.error('Erro ao limpar recentes:', e);

      if (mountedRef.current) {
        setRecents(prev);
      }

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
