import { Dispatch, SetStateAction } from 'react';
import type { LatLng } from 'react-native-maps';

export type BusEvent =
  | {
      type: 'toast';
      message: string;
      duration?: number;
      action?: { label: string; onPress?: () => void };
    }
  | {
      type: 'dialog';
      title?: string;
      message: string;
      actions?: { label: string; onPress?: () => void }[];
    };

export type Handler = (e: BusEvent) => void;

export interface EventBusContextData {
  publish: (e: BusEvent) => void;
  subscribe: (h: Handler) => () => void;
}

export interface UserLocation {
  latitude: number;
  longitude: number;
}

export type Result<Code extends string = string> =
  | { ok: true }
  | { ok: false; code: Code; message: string };

export interface AppContextData {
  isLoading: boolean;
  userLocation: UserLocation | null;
  setUserLocation: Dispatch<SetStateAction<UserLocation | null>>;
  fetchUserLocation: () => Promise<Result<'PERMISSION_DENIED' | 'UNKNOWN'>>;
  permissionStatus: 'undetermined' | 'granted' | 'denied';
  lastLocError: { code: 'PERMISSION_DENIED' | 'UNAVAILABLE' | 'UNKNOWN'; message: string } | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface AuthContextData {
  user: User | null;
  isAuthenticated: boolean;
  authToken: string | null;
  loading: boolean;
  signIn: (token: string, user: User) => Promise<Result<'INVALID_INPUT' | 'PERSISTENCE'>>;
  signOut: () => Promise<Result<'PERSISTENCE'>>;
}

export interface FeedbackAction {
  label: string;
  onPress?: () => void;
}

export interface NotifyOptions {
  title: string;
  message: string;
  actions?: FeedbackAction[];
}

export interface ToastAction {
  label: string;
  onPress?: () => void;
}

export interface ToastOptions {
  message: string;
  duration?: number;
  action?: ToastAction;
}

export interface FeedbackContextData {
  notify: (opts: NotifyOptions) => void;
  toast: (opts: ToastOptions) => void;
}

export interface NotificationContextData {
  expoPushToken: string | null;
  requestPermission: () => Promise<boolean>;
  scheduleNotification: (title: string, body: string, data?: Record<string, any>) => Promise<void>;
  lastNotification: import('expo-notifications').Notification | null;
  notificationsEnabled: boolean;
  toggleNotifications: () => Promise<void>;
}

export type AppTheme = 'light' | 'dark';

export interface PreferencesContextData {
  theme: AppTheme;
  toggleTheme: () => Promise<Result<'PERSISTENCE'>>;
}

export interface Place {
  id: string;
  address: string;
  description: string;
  latitude: number;
  longitude: number;
  timestamp?: number;
}

export interface PlacesContextData {
  selectedOrigin: Place | null;
  selectedDestination: Place | null;
  recents: Place[];
  hydrated: boolean;
  setOrigin: (p: Place | null) => void;
  setDestination: (p: Place | null) => void;
  addRecent: (p: Place) => Promise<Result<'PERSISTENCE'>>;
  removeRecent: (id: string) => Promise<Result<'PERSISTENCE'>>;
  clearRecents: () => Promise<Result<'PERSISTENCE'>>;
}

export type TravelMode = 'car' | 'motorbike' | 'walk';

export interface DraftRoute {
  origin?: Place;
  destination?: Place;
  travelMode?: TravelMode;
}

export interface ActiveRoute {
  origin: Place;
  destination: Place;
  travelMode: TravelMode;
  coords: LatLng[];
  distanceMeters?: number;
  durationSeconds?: number;
}

export type RouteStatus = 'idle' | 'draft' | 'calculating' | 'active';

export interface DirectionsContextData {
  draft: DraftRoute;
  active: ActiveRoute | null;
  status: RouteStatus;
  lastError: string | null;
  setDraft(patch: Partial<DraftRoute>): void;
  clearDraft(): void;
  startFromDraft(): Promise<void>;
  recalculate(): Promise<void>;
  recalculateFrom(originOverride: Place): Promise<void>;
  end(): void;
  hasDraft: boolean;
  hasBothEnds: boolean;
  isActive: boolean;
  isCalculating: boolean;
}
