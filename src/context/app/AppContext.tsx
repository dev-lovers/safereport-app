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

import { AppContextData, UserLocation } from '../types';

const AppContext = createContext<AppContextData | null>(null);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [isLoading, setIsLoading] = useState(false);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  const fetchUserLocation = useCallback(async () => {
    setIsLoading(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') throw new Error('Permissão de localização negada.');

      const location = await Location.getCurrentPositionAsync({});
      const coords = {
        latitude: location.coords.latitude,
        longitude: location.coords.longitude,
      };
      setUserLocation(coords);
      await AsyncStorage.setItem('userLocation', JSON.stringify(coords));
    } catch (error) {
      console.error('Erro ao obter localização:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const loadPersistedLocation = useCallback(async () => {
    const stored = await AsyncStorage.getItem('userLocation');
    if (stored) setUserLocation(JSON.parse(stored));
  }, []);

  useEffect(() => {
    loadPersistedLocation();
    fetchUserLocation();

    const startWatching = async () => {
      try {
        const { status } = await Location.getForegroundPermissionsAsync();
        if (status !== 'granted') return;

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
        console.error('Erro ao iniciar watch de localização:', err);
      }
    };

    startWatching();

    return () => {
      watchRef.current?.remove();
      watchRef.current = null;
    };
  }, [loadPersistedLocation, fetchUserLocation]);

  const value = useMemo(
    () => ({
      isLoading,
      userLocation,
      setUserLocation,
      fetchUserLocation,
    }),
    [isLoading, userLocation, fetchUserLocation],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext deve ser usado dentro de um AppProvider.');
  return ctx;
}
