import {
  type GeocodeResult,
  Occurrence,
  OccurrenceListResponse,
  type PlaceSuggestionsResponse,
  type ReverseGeocodeResult,
  ReviewRequest,
  ReviewResponse,
} from '@types';

import { http } from './http';

const apiClient = {
  async fetchOccurrences(params: {
    latitude: number;
    longitude: number;
  }): Promise<OccurrenceListResponse> {
    const { data } = await http.post<OccurrenceListResponse>('/occurrences', params);
    return data;
  },

  async analyzeOccurrencesHotspots(params: {
    latitude: number;
    longitude: number;
  }): Promise<OccurrenceListResponse> {
    const { data } = await http.post<OccurrenceListResponse>('/occurrences/hotspots', params);
    return data;
  },

  async fetchPlaceSuggestions(query: string): Promise<PlaceSuggestionsResponse> {
    const { data } = await http.get<PlaceSuggestionsResponse>('/suggestions', {
      params: { query },
    });
    return data;
  },

  async geocodePlace(address: string): Promise<GeocodeResult> {
    const { data } = await http.get<GeocodeResult>('/geocoding', {
      params: { address },
    });
    return data;
  },

  async reverseGeocodeCoordinates(
    latitude: number,
    longitude: number,
  ): Promise<ReverseGeocodeResult> {
    const { data } = await http.get<ReverseGeocodeResult>('/geocoding/reverse', {
      params: { latitude, longitude },
    });
    return data;
  },

  async createReview(payload: ReviewRequest): Promise<ReviewResponse> {
    const { data } = await http.post<ReviewResponse>('/reviews', payload);
    return data;
  },
};

export async function fetchOccurrencesByCoordinates(
  lat: number,
  lng: number,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrences({ latitude: lat, longitude: lng });
  return res.data;
}

export async function loadOccurrencesNearCoordinates(
  lat: number,
  lng: number,
): Promise<Occurrence[]> {
  const res = await apiClient.analyzeOccurrencesHotspots({ latitude: lat, longitude: lng });
  return res.data;
}

export function getPlaceSuggestions(input: string): Promise<PlaceSuggestionsResponse> {
  return apiClient.fetchPlaceSuggestions(input);
}

export function geocodeAddress(address: string): Promise<GeocodeResult> {
  return apiClient.geocodePlace(address);
}

export function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
): Promise<ReverseGeocodeResult> {
  return apiClient.reverseGeocodeCoordinates(latitude, longitude);
}

export function submitReview(payload: ReviewRequest): Promise<ReviewResponse> {
  return apiClient.createReview(payload);
}
