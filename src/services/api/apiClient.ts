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
  fetchOccurrencesFromApi(
    latitude: number,
    longitude: number,
    config?: ReqConfig,
  ): Promise<OccurrenceListResponse> {
    return get<OccurrenceListResponse>('/occurrences', {
      ...config,
      params: { ...(config?.params ?? {}), latitude, longitude },
    });
  },

  /*fetchOccurrencesHotspotsFromApi(
    latitude: number,
    longitude: number,
    config?: ReqConfig,
  ): Promise<OccurrenceListResponse> {
    return get<OccurrenceListResponse>('/occurrences/hotspots', {
      ...config,
      params: { ...(config?.params ?? {}), latitude, longitude },
    });
  },*/

  fetchOccurrencesHotspotsFromApi(config?: ReqConfig): Promise<OccurrenceListResponse> {
    return get<OccurrenceListResponse>('/occurrences/hotspots', config);
  },

  fetchPlaceSuggestionsFromApi(
    query: string,
    config?: ReqConfig,
  ): Promise<PlaceSuggestionsResponse> {
    return get<PlaceSuggestionsResponse>('/suggestions', {
      ...config,
      params: { ...(config?.params ?? {}), query },
    });
  },

  fetchGeocodeFromApi(address: string, config?: ReqConfig): Promise<GeocodeResult> {
    return get<GeocodeResult>('/geocoding', {
      ...config,
      params: { ...(config?.params ?? {}), address },
    });
  },

  fetchReverseGeocodeFromApi(
    latitude: number,
    longitude: number,
    config?: ReqConfig,
  ): Promise<ReverseGeocodeResult> {
    return get<ReverseGeocodeResult>('/geocoding/reverse', {
      ...config,
      params: { ...(config?.params ?? {}), latitude, longitude },
    });
  },

  submitReviewToApi(payload: ReviewRequest, config?: ReqConfig): Promise<ReviewResponse> {
    return post<ReviewResponse, ReviewRequest>('/reviews', payload, config);
  },
};

export async function getOccurrencesData(
  latitude: number,
  longitude: number,
  config?: ReqConfig,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrencesFromApi(latitude, longitude, config);
  return res.data;
}

/*export async function getOccurrencesHotspotsData(
  latitude: number,
  longitude: number,
  config?: ReqConfig,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrencesHotspotsFromApi(latitude, longitude, config);
  return res.data;
}*/

export async function getOccurrencesHotspotsData(
  config?: ReqConfig,
): Promise<Occurrence[]> {
  const res = await apiClient.fetchOccurrencesHotspotsFromApi(config);
  return res.data;
}

export function getPlaceSuggestionsData(
  input: string,
  config?: ReqConfig,
): Promise<PlaceSuggestionsResponse> {
  return apiClient.fetchPlaceSuggestionsFromApi(input, config);
}

export function getGeocodeData(
  address: string,
  config?: ReqConfig,
): Promise<GeocodeResult> {
  return apiClient.fetchGeocodeFromApi(address, config);
}

export function getReverseGeocodeData(
  latitude: number,
  longitude: number,
  config?: ReqConfig,
): Promise<ReverseGeocodeResult> {
  return apiClient.fetchReverseGeocodeFromApi(latitude, longitude, config);
}

export function submitReview(
  payload: ReviewRequest,
  config?: ReqConfig,
): Promise<ReviewResponse> {
  return apiClient.submitReviewToApi(payload, config);
}

export { isCanceledError };
export type { ApiError };
