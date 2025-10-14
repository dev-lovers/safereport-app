import { pointToPolylineDistanceMeters } from '@services';
import { Args, Place } from '@types';
import { useEffect, useRef } from 'react';

export function useRouteDeviation({
  isActive,
  routeCoords,
  userLocation,
  status,
  onRecalculateFrom,
  deviationMeters = 90,
  minIntervalMs = 15000,
  periodicRefreshMs = 90000,
}: Args) {
  const lastAutoRef = useRef(0);
  const lastPeriodicRef = useRef(0);

  useEffect(() => {
    if (!isActive || !routeCoords?.length || !userLocation) return;
    if (status === 'calculating') return;

    const now = Date.now();
    const sinceLast = now - lastAutoRef.current;

    const d = pointToPolylineDistanceMeters(
      { latitude: userLocation.latitude, longitude: userLocation.longitude },
      routeCoords,
    );

    const deviated = d > deviationMeters;

    const shouldPeriodic = now - lastPeriodicRef.current > periodicRefreshMs;

    if ((deviated && sinceLast > minIntervalMs) || shouldPeriodic) {
      lastAutoRef.current = now;
      if (shouldPeriodic) lastPeriodicRef.current = now;

      const originOverride: Place = {
        id: 'current-location',
        address: '',
        description: 'Posição atual',
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
      };

      onRecalculateFrom(originOverride).catch(() => {});
    }
  }, [
    isActive,
    routeCoords,
    userLocation?.latitude,
    userLocation?.longitude,
    status,
    onRecalculateFrom,
    deviationMeters,
    minIntervalMs,
    periodicRefreshMs,
  ]);
}
