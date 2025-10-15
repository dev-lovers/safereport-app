import {
  Occurrence,
  OccurrenceListResponse,
  ReviewRequest,
  ReviewResponse,
  type GeocodeResult,
  type PlaceSuggestionsResponse,
  type ReverseGeocodeResult,
} from '@types';
import type { AxiosRequestConfig } from 'axios';

import { http, isCanceledError, toApiError, type ApiError } from './http';

type ReqConfig = Pick<AxiosRequestConfig, 'signal' | 'params'>;

async function get<T>(url: string, config?: ReqConfig): Promise<T> {
  try {
    const { data } = await http.get<T>(url, config);
    return data;
  } catch (e) {
    throw toApiError(e);
  }
}

async function post<T, B = unknown>(url: string, body?: B, config?: ReqConfig): Promise<T> {
  try {
    const { data } = await http.post<T>(url, body, config);
    return data;
  } catch (e) {
    throw toApiError(e);
  }
}

const apiClient = {
  fetchOccurrences(
    params: { latitude: number; longitude: number },
    config?: ReqConfig,
  ): Promise<OccurrenceListResponse> {
    return post<OccurrenceListResponse>('/occurrences', params, config);
  },

  fetchOccurrencesHotspots(
    params: { latitude: number; longitude: number },
    config?: ReqConfig,
  ): Promise<OccurrenceListResponse> {
    return post<OccurrenceListResponse>('/occurrences/hotspots', params, config);
  },

  fetchPlaceSuggestions(query: string, config?: ReqConfig): Promise<PlaceSuggestionsResponse> {
    return get<PlaceSuggestionsResponse>('/suggestions', {
      ...config,
      params: { ...(config?.params ?? {}), query },
    });
  },

  geocodePlace(address: string, config?: ReqConfig): Promise<GeocodeResult> {
    return get<GeocodeResult>('/geocoding', {
      ...config,
      params: { ...(config?.params ?? {}), address },
    });
  },

  reverseGeocodeCoordinates(
    latitude: number,
    longitude: number,
    config?: ReqConfig,
  ): Promise<ReverseGeocodeResult> {
    return get<ReverseGeocodeResult>('/geocoding/reverse', {
      ...config,
      params: { ...(config?.params ?? {}), latitude, longitude },
    });
  },

  createReview(payload: ReviewRequest, config?: ReqConfig): Promise<ReviewResponse> {
    return post<ReviewResponse, ReviewRequest>('/reviews', payload, config);
  },
};

export async function fetchOccurrences(
  lat: number,
  lng: number,
  config?: ReqConfig,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrences({ latitude: lat, longitude: lng }, config);
  return res.data;
}

export async function fetchOccurrencesHotspots(
  lat: number,
  lng: number,
  config?: ReqConfig,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrencesHotspots({ latitude: lat, longitude: lng }, config);
  return res.data;
}

export function fetchPlaceSuggestions(
  input: string,
  config?: ReqConfig,
): Promise<PlaceSuggestionsResponse> {
  return apiClient.fetchPlaceSuggestions(input, config);
}

export function geocodePlace(address: string, config?: ReqConfig): Promise<GeocodeResult> {
  return apiClient.geocodePlace(address, config);
}

export function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
  config?: ReqConfig,
): Promise<ReverseGeocodeResult> {
  return apiClient.reverseGeocodeCoordinates(latitude, longitude, config);
}

export function submitReview(payload: ReviewRequest, config?: ReqConfig): Promise<ReviewResponse> {
  return apiClient.createReview(payload, config);
}

export { isCanceledError };
export type { ApiError };
