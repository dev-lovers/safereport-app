import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Location from 'expo-location';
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
import { AppState } from 'react-native';

import type { AppContextData, Result, UserLocation } from '../types';

const AppContext = createContext<AppContextData | null>(null);

const STORAGE_KEY = '@safereport:userLocation';

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [permissionStatus, setPermissionStatus] =
    useState<AppContextData['permissionStatus']>('undetermined');
  const [lastLocError, setLastLocError] = useState<AppContextData['lastLocError']>(null);

  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const lastPersistAtRef = useRef(0);
  const appStateRef = useRef(AppState.currentState);

  const persistLocation = useCallback(async (coords: UserLocation) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(coords));
    } catch (err) {
      if (__DEV__) console.warn('Falha ao persistir userLocation:', err);
    }
  }, []);

  const loadPersistedLocation = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);

      if (!raw) return;

      const parsed = JSON.parse(raw) as Partial<UserLocation>;

      if (parsed && typeof parsed.latitude === 'number' && typeof parsed.longitude === 'number') {
        setUserLocation({ latitude: parsed.latitude, longitude: parsed.longitude });
      } else {
        await AsyncStorage.removeItem(STORAGE_KEY);
      }
    } catch (err) {
      if (__DEV__) console.warn('Falha ao carregar userLocation persistida:', err);
      try {
        await AsyncStorage.removeItem(STORAGE_KEY);
      } catch {}
    }
  }, []);

  const stopWatching = useCallback(() => {
    try {
      watchRef.current?.remove();
    } catch {}
    watchRef.current = null;
  }, []);

  const startWatching = useCallback(async () => {
    try {
      const perm = await Location.getForegroundPermissionsAsync();

      if (perm.status !== 'granted') {
        return;
      }

      stopWatching();

      const sub = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          distanceInterval: 10,
          timeInterval: 5000,
        },
        loc => {
          const coords = {
            latitude: loc.coords.latitude,
            longitude: loc.coords.longitude,
          };

          setUserLocation(coords);

          const now = Date.now();

          if (now - lastPersistAtRef.current >= 60_000) {
            persistLocation(coords).catch(() => {});

            lastPersistAtRef.current = now;
          }
        },
      );

      watchRef.current = sub;
    } catch (err) {
      if (__DEV__) console.error('Erro ao iniciar watch de localização:', err);

      setLastLocError({
        code: 'UNAVAILABLE',
        message: 'Não foi possível acompanhar sua localização.',
      });
    }
  }, [persistLocation, stopWatching]);

  const requestPositionOnce = useCallback(async (): Promise<
    Result<'PERMISSION_DENIED' | 'UNKNOWN'>
  > => {
    try {
      const fg = await Location.getForegroundPermissionsAsync();

      let status = fg.status;

      if (status === 'undetermined') {
        ({ status } = await Location.requestForegroundPermissionsAsync());
      }

      if (status !== 'granted') {
        setPermissionStatus('denied');

        setLastLocError({
          code: 'PERMISSION_DENIED',
          message: 'Permissão de localização negada.',
        });

        return {
          ok: false,
          code: 'PERMISSION_DENIED',
          message: 'Permissão de localização negada.',
        };
      }

      setPermissionStatus('granted');

      const servicesOn = await Location.hasServicesEnabledAsync();

      if (!servicesOn) {
        setLastLocError({
          code: 'UNAVAILABLE',
          message: 'Serviços de localização desativados no dispositivo.',
        });

        return { ok: false, code: 'UNKNOWN', message: 'Serviços de localização desativados.' };
      }

      const pos = await Location.getCurrentPositionAsync({
        // Ajustar caso precise menos consumo de bateria:
        // accuracy: Location.Accuracy.Balanced,
        // maximumAge: 10000,
        // timeout: 10000,
      });

      const coords = {
        latitude: pos.coords.latitude,
        longitude: pos.coords.longitude,
      };

      setUserLocation(coords);

      await persistLocation(coords);

      lastPersistAtRef.current = Date.now();

      return { ok: true };
    } catch (err) {
      if (__DEV__) console.error('Falha ao obter a posição atual:', err);

      setLastLocError({
        code: 'UNKNOWN',
        message: 'Falha ao obter sua localização.',
      });

      return { ok: false, code: 'UNKNOWN', message: 'Falha ao obter sua localização.' };
    }
  }, [persistLocation]);

  const fetchUserLocation = useCallback(async (): Promise<
    Result<'PERMISSION_DENIED' | 'UNKNOWN'>
  > => {
    setIsLoading(true);

    setLastLocError(null);

    try {
      const res = await requestPositionOnce();

      if (res.ok) {
        await startWatching();
      }

      return res;
    } finally {
      setIsLoading(false);
    }
  }, [requestPositionOnce, startWatching]);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      await loadPersistedLocation();

      const fg = await Location.getForegroundPermissionsAsync();

      if (cancelled) return;

      if (fg.status === 'granted') {
        setPermissionStatus('granted');
        try {
          const pos = await Location.getCurrentPositionAsync({});

          const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };

          if (cancelled) return;

          setUserLocation(coords);

          await persistLocation(coords);

          lastPersistAtRef.current = Date.now();

          await startWatching();
        } catch (err) {
          if (__DEV__) console.error('Falha ao obter posição inicial:', err);

          setLastLocError({ code: 'UNKNOWN', message: 'Falha ao obter sua localização.' });
        }
      } else if (fg.status === 'denied') {
        setPermissionStatus('denied');
      } else {
        const res = await requestPositionOnce();

        if (!cancelled && res.ok) await startWatching();
      }
    })();

    return () => {
      cancelled = true;

      stopWatching();
    };
  }, [loadPersistedLocation, persistLocation, startWatching, stopWatching]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', async nextState => {
      const prev = appStateRef.current;

      appStateRef.current = nextState;

      if (nextState.match(/inactive|background/)) {
        stopWatching();

        return;
      }

      if (prev.match(/inactive|background/) && nextState === 'active') {
        try {
          const fg = await Location.getForegroundPermissionsAsync();

          if (fg.status === 'granted' && permissionStatus !== 'granted') {
            setPermissionStatus('granted');

            const res = await requestPositionOnce();

            if (res.ok) await startWatching();
          } else if (fg.status === 'granted' && !watchRef.current) {
            const res = await requestPositionOnce();

            if (res.ok) await startWatching();
          } else if (fg.status === 'denied' && permissionStatus === 'granted') {
            setPermissionStatus('denied');

            stopWatching();
          }
        } catch (err) {
          if (__DEV__) console.warn('Falha ao revalidar permissão ao voltar ao app:', err);
        }
      }
    });

    return () => sub.remove();
  }, [permissionStatus, requestPositionOnce, startWatching, stopWatching]);

  const value = useMemo<AppContextData>(
    () => ({
      isLoading,
      userLocation,
      setUserLocation,
      fetchUserLocation,
      permissionStatus,
      lastLocError,
    }),
    [isLoading, userLocation, fetchUserLocation, permissionStatus, lastLocError],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext deve ser usado dentro de um AppProvider.');
  return ctx;
}
