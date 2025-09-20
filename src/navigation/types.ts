import { NavigatorScreenParams } from '@react-navigation/native';

export type HomeStackParamList = {
  HomeScreen: undefined;
};

export type Place = {
  id: string;
  address: string;
  description: string;
  latitude: number;
  longitude: number;
};

export type TravelMode = 'car' | 'motorbike' | 'transit' | 'walk';

export type MapStackParamList = {
  MapScreen:
    | undefined
    | {
        draftRoute?: {
          origin?: Place;
          destination?: Place;
          travelMode?: TravelMode;
        };
        confirmStart?: boolean;
        source?: 'DirectionsFlow';
      };
  DirectionsScreen: undefined;
  PlaceSearchScreen: {
    target: 'origin' | 'destination';
    initialQuery?: string;
    carry?: {
      otherPlace?: Place;
      travelMode?: TravelMode;
      useUserLocationAsOrigin?: boolean;
    };
    next?: keyof MapStackParamList;
  };
};

export type ReportStackParamList = {
  ReportScreen: undefined;
};

export type ProfileStackParamList = {
  ProfileScreen: undefined;
  SettingsScreen: undefined;
};

export type RootTabParamList = {
  HomeStack: NavigatorScreenParams<HomeStackParamList>;
  MapStack: NavigatorScreenParams<MapStackParamList>;
  ReportStack: NavigatorScreenParams<ReportStackParamList>;
  ProfileStack: NavigatorScreenParams<ProfileStackParamList>;
};

export type RootStackParamList = {
  Root: NavigatorScreenParams<RootTabParamList>;
  AuthScreen: undefined;
};
