import { LatLng } from 'react-native-maps';

import { Place, TravelMode } from '../context';

export type UUID = string;
export type ISODateString = string;

export interface HotspotsRequest {
  latitude: number;
  longitude: number;
}

export interface RegionInfo {
  id: UUID;
  region: string;
  state: string;
  enabled: boolean;
}

export interface IdName {
  id: UUID;
  name: string;
}

export interface IdNameType extends IdName {
  type: string;
}

export interface OccurrenceTransport {
  id: UUID;
  occurrenceId: UUID;
  transport: IdName;
  interruptedTransport: boolean;
  dateInterruption: ISODateString;
  releaseDate: ISODateString;
  transportDescription: string;
}

export interface VictimCircumstance extends IdNameType {}

export interface Victim {
  id: UUID;
  occurrenceId: UUID;
  type: string;
  situation: string;
  circumstances: VictimCircumstance[];
  deathDate: ISODateString | null;
  personType: string;
  age: number | null;
  ageGroup: IdName;
  genre: IdName;
  race: string;
  place: IdName;
  serviceStatus: IdNameType;
  qualifications: IdNameType[];
  politicalPosition: IdNameType;
  politicalStatus: IdNameType;
  partie: null;
  coorporation: IdName;
  agentPosition: IdNameType;
  agentStatus: IdNameType;
  unit: string;
}

export interface OccurrenceContextInfo {
  mainReason: IdName;
  complementaryReasons: IdName[];
  clippings: IdName[];
  massacre: boolean;
  policeUnit: string;
}

export interface Occurrence {
  id: UUID;
  documentNumber: number;
  address: string;
  state: IdName;
  region: RegionInfo;
  city: IdName;
  neighborhood: IdName;
  subNeighborhood: IdName | null;
  locality: IdName | null;
  latitude: number;
  longitude: number;
  date: ISODateString;
  policeAction: boolean;
  agentPresence: boolean;
  relatedRecord: string | null;
  contextInfo: OccurrenceContextInfo;
  transports: OccurrenceTransport[];
  victims: Victim[];
  animalVictims: unknown[];
  cluster: number;
}

export interface HotspotsResponse {
  message: string;
  data: Occurrence[];
}

export interface ApiPlace {
  id: string;
  address: string;
  description: string;
  latitude: number;
  longitude: number;
}

export type AutocompleteResponse = ApiPlace[];

export type GeocodeResponse = ApiPlace;

export type ReverseGeocodeResponse = ApiPlace;

export type FetchRouteParams = {
  origin: Place;
  destination: Place;
  travelMode: TravelMode;
  signal?: AbortSignal;
};

export type FetchRouteResult = {
  coords: LatLng[];
  distanceMeters?: number;
  durationSeconds?: number;
};

export type FeedbackPayload = {
  ratings: { map: number; routes: number; reportPortal: number };
  comment: string | null;
  createdAt: string;
};
