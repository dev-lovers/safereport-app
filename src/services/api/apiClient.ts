import {
  type GeocodeResult,
  Occurrence,
  OccurrenceListResponse,
  type PlaceSuggestionsResponse,
  type ReverseGeocodeResult,
  ReviewRequest,
  ReviewResponse,
} from '@types';
import { AxiosRequestConfig } from 'axios';

import { http, toApiError } from './http';

type RequestConfig = {
  timeout?: AxiosRequestConfig['timeout'];
  params?: AxiosRequestConfig['params'];
};

function buildAxiosConfig(config?: RequestConfig): AxiosRequestConfig {
  return {
    timeout: config?.timeout,
    params: config?.params,
  };
}

async function get<T>(url: string, config?: RequestConfig): Promise<T> {
  try {
    const { data } = await http.get<T>(url, buildAxiosConfig(config));
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

async function post<T, B = unknown>(url: string, body?: B, config?: RequestConfig): Promise<T> {
  try {
    const { data } = await http.post<T>(url, body, buildAxiosConfig(config));
    return data;
  } catch (err) {
    throw toApiError(err);
  }
}

export async function getOccurrencesData(
  latitude: number,
  longitude: number,
  config?: RequestConfig,
): Promise<Occurrence[]> {
  const response = await get<OccurrenceListResponse>('/occurrences/', {
    ...config,
    params: {
      ...(config?.params ?? {}),
      latitude,
      longitude,
    },
  });

  return response.data;
}

/*export async function getOccurrencesHotspotsData(
  latitude: number,
  longitude: number,
  config?: RequestConfig,
): Promise<Occurrence[]> {
  const response = await get<OccurrenceListResponse>('/occurrences/hotspots', {
    ...config,
    params: {
      ...(config?.params ?? {}),
      latitude,
      longitude,
    },
  });

  return response.data;
}*/

export async function getOccurrencesHotspotsData(config?: RequestConfig): Promise<Occurrence[]> {
  const response = await get<OccurrenceListResponse>('/occurrences/hotspots', config);
  return response.data;
}

export function getPlaceSuggestionsData(
  query: string,
  config?: RequestConfig,
): Promise<PlaceSuggestionsResponse> {
  return get<PlaceSuggestionsResponse>('/suggestions', {
    ...config,
    params: {
      ...(config?.params ?? {}),
      query,
    },
  });
}

export function getGeocodeData(address: string, config?: RequestConfig): Promise<GeocodeResult> {
  return get<GeocodeResult>('/geocoding/', {
    ...config,
    params: {
      ...(config?.params ?? {}),
      address,
    },
  });
}

export function getReverseGeocodeData(
  latitude: number,
  longitude: number,
  config?: RequestConfig,
): Promise<ReverseGeocodeResult> {
  return get<ReverseGeocodeResult>('/geocoding/reverse', {
    ...config,
    params: {
      ...(config?.params ?? {}),
      latitude,
      longitude,
    },
  });
}

export function submitReview(
  payload: ReviewRequest,
  config?: RequestConfig,
): Promise<ReviewResponse> {
  return post<ReviewResponse, ReviewRequest>('/reviews/', payload, config);
}
