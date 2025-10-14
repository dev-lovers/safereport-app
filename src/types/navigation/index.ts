import { NavigatorScreenParams } from '@react-navigation/native';

import { Place, type TravelMode } from '../contexts';

export type HomeStackParamList = {
  HomeScreen: undefined;
};

export type MapStackParamList = {
  MapScreen:
    | undefined
    | {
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
  PrivacyScreen: undefined;
  AboutScreen: undefined;
  FeedbackScreen: undefined;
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
