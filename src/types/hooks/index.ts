import type { LatLng } from 'react-native-maps';

export type ResetMode = 'preserve-user' | 'clear-all';

import { Place, type RouteStatus, UserLocation } from '../contexts';

export interface Args {
  isActive: boolean;
  routeCoords: LatLng[] | undefined;
  userLocation: UserLocation | null | undefined;
  status: RouteStatus;
  onRecalculateFrom: (originOverride: Place) => Promise<void>;
  deviationMeters?: number;
  minIntervalMs?: number;
  periodicRefreshMs?: number;
}
