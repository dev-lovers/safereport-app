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

type ReqConfig = Pick<AxiosRequestConfig, 'signal' | 'params' | 'timeout'>;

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
    latitude: number,
    longitude: number,
    config?: ReqConfig,
  ): Promise<OccurrenceListResponse> {
    return get<OccurrenceListResponse>('/occurrences', {
      ...config,
      params: { ...(config?.params ?? {}), latitude, longitude },
    });
  },

  /*fetchOccurrencesHotspots(
    latitude: number,
    longitude: number,
    config?: ReqConfig,
  ): Promise<OccurrenceListResponse> {
    return get<OccurrenceListResponse>('/occurrences/hotspots', {
      ...config,
      params: { ...(config?.params ?? {}), latitude, longitude },
    });
  },*/

  fetchOccurrencesHotspots(config?: ReqConfig): Promise<OccurrenceListResponse> {
    return get<OccurrenceListResponse>('/occurrences/hotspots', config);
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

/*export async function fetchOccurrences(
  latitude: number,
  longitude: number,
  config?: ReqConfig,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrences(latitude, longitude, config);
  return res.data;
}*/

/*export async function fetchOccurrencesHotspots(
  latitude: number,
  longitude: number,
  config?: ReqConfig,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrencesHotspots(latitude, longitude, config);
  return res.data;
}*/

export async function fetchOccurrencesHotspots(config?: ReqConfig): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrencesHotspots(config);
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
