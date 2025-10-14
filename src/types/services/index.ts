import type { LatLng } from 'react-native-maps';

import { Place, type TravelMode } from '../contexts';

export type UUID = string;
export type ISODateString = string;

export interface NamedRef {
  id: UUID;
  name: string;
}
export interface TypedRef extends NamedRef {
  type: string;
}

export interface RegionMetadata {
  id: UUID;
  region: string;
  state: string;
  enabled: boolean;
}

export interface TransportDisruption {
  id: UUID;
  occurrenceId: UUID;
  transport: NamedRef;
  interruptedTransport: boolean;
  dateInterruption: ISODateString;
  releaseDate: ISODateString;
  transportDescription: string;
}

export interface VictimCircumstance extends TypedRef {}

export interface Victim {
  id: UUID;
  occurrenceId: UUID;
  type: string;
  situation: string;
  circumstances: VictimCircumstance[];
  deathDate: ISODateString | null;
  personType: string;
  age: number | null;
  ageGroup: NamedRef;
  genre: NamedRef;
  race: string;
  place: NamedRef;
  serviceStatus: TypedRef;
  qualifications: TypedRef[];
  politicalPosition: TypedRef;
  politicalStatus: TypedRef;
  partie: string | null;
  coorporation: NamedRef;
  agentPosition: TypedRef;
  agentStatus: TypedRef;
  unit: string;
}

export interface OccurrenceContext {
  mainReason: NamedRef;
  complementaryReasons: NamedRef[];
  clippings: NamedRef[];
  massacre: boolean;
  policeUnit: string;
}

export interface Occurrence {
  id: UUID;
  documentNumber: number;
  address: string;
  state: NamedRef;
  region: RegionMetadata;
  city: NamedRef;
  neighborhood: NamedRef;
  subNeighborhood: NamedRef | null;
  locality: NamedRef | null;
  latitude: number;
  longitude: number;
  date: ISODateString;
  policeAction: boolean;
  agentPresence: boolean;
  relatedRecord: string | null;
  contextInfo: OccurrenceContext;
  transports: TransportDisruption[];
  victims: Victim[];
  animalVictims: unknown[];
  cluster?: number;
}

export interface OccurrenceListResponse {
  message: string;
  data: Occurrence[];
}

export interface PlaceSuggestion {
  id: string;
  address: string;
  description: string;
  latitude: number;
  longitude: number;
}
export type PlaceSuggestionsResponse = PlaceSuggestion[];
export type GeocodeResult = PlaceSuggestion;
export type ReverseGeocodeResult = PlaceSuggestion;

export interface ReviewRatings {
  map: number;
  routes: number;
  reportPortal: number;
}

export interface ReviewRequest {
  ratings: ReviewRatings;
  comment: string | null;
}

export interface ReviewResponse {
  message: string;
  review: ReviewRequest;
}

export interface RiskOptions {
  enabled?: boolean;
  sigmaMeters?: number;
  influenceRadiusMeters?: number;
  sampleEveryMeters?: number;
  durationWeight?: number;
  riskWeight?: number;
  occurrenceSamplePoints?: number;
}

export interface FetchRouteGoogleArgs {
  origin: Place;
  destination: Place;
  travelMode: TravelMode;
  signal?: AbortSignal;
  occurrences?: Occurrence[];
  risk?: RiskOptions;
}

export interface Candidate {
  coords: LatLng[];
  distanceMeters: number;
  durationSeconds: number;
  riskScore: number;
  cost: number;
}
