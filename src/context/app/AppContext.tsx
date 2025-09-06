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

import { AppContextData, Result, UserLocation } from '../types';

const AppContext = createContext<AppContextData | null>(null);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);
  const [permissionStatus, setPermissionStatus] = useState<'undetermined' | 'granted' | 'denied'>(
    'undetermined',
  );
  const [lastLocError, setLastLocError] = useState<null | {
    code: 'PERMISSION_DENIED' | 'UNAVAILABLE' | 'UNKNOWN';
    message: string;
  }>(null);

  const fetchUserLocation = useCallback(async (): Promise<
    Result<'PERMISSION_DENIED' | 'UNKNOWN'>
  > => {
    setIsLoading(true);
    setLastLocError(null);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();

      if (status !== 'granted') {
        setPermissionStatus('denied');
        setLastLocError({ code: 'PERMISSION_DENIED', message: 'Permissão de localização negada.' });
        return {
          ok: false,
          code: 'PERMISSION_DENIED',
          message: 'Permissão de localização negada.',
        };
      }
      setPermissionStatus('granted');

      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      setUserLocation(coords);
      await AsyncStorage.setItem('userLocation', JSON.stringify(coords));
      return { ok: true };
    } catch (error) {
      if (__DEV__) console.error('Erro ao obter localização:', error);

      setLastLocError({ code: 'UNKNOWN', message: 'Falha ao obter localização.' });
      return { ok: false, code: 'UNKNOWN', message: 'Falha ao obter localização.' };
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadPersistedLocation = useCallback(async () => {
    try {
      const stored = await AsyncStorage.getItem('userLocation');
      if (!stored) return;
      const parsed = JSON.parse(stored) as UserLocation;
      if (typeof parsed?.latitude === 'number' && typeof parsed?.longitude === 'number') {
        setUserLocation(parsed);
      } else {
        await AsyncStorage.removeItem('userLocation');
      }
    } catch (err) {
      if (__DEV__) console.error('Erro ao ler userLocation do AsyncStorage:', err);

      await AsyncStorage.removeItem('userLocation');
    }
  }, []);

  useEffect(() => {
    loadPersistedLocation();
    fetchUserLocation();

    const startWatching = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') {
          setPermissionStatus('denied');
          return;
        }
        setPermissionStatus('granted');

        const subscription = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 5000,
            distanceInterval: 10,
          },
          location => {
            const coords = {
              latitude: location.coords.latitude,
              longitude: location.coords.longitude,
            };
            setUserLocation(coords);
          },
        );
        watchRef.current = subscription;
      } catch (err) {
        if (__DEV__) console.error('Erro ao iniciar watch de localização:', err);

        setLastLocError({
          code: 'UNAVAILABLE',
          message: 'Não foi possível acompanhar sua localização.',
        });
      }
    };

    startWatching();

    return () => {
      watchRef.current?.remove();
      watchRef.current = null;
    };
  }, [loadPersistedLocation, fetchUserLocation]);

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
