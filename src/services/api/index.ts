import { http } from './http';
import type {
  AutocompleteResponse,
  GeocodeResponse,
  HotspotsRequest,
  HotspotsResponse,
  Occurrence,
  ReverseGeocodeResponse,
} from './types';

export * from './types';

const apiClient = {
  async getHotspots(body: HotspotsRequest): Promise<HotspotsResponse> {
    const { data } = await http.post<HotspotsResponse>('/occurrences/hotspots', body, {});
    return data;
  },

  async autocomplete(query: string): Promise<AutocompleteResponse> {
    const { data } = await http.get<AutocompleteResponse>('/places/autocomplete', {
      params: { query },
    });
    return data;
  },

  async geocode(address: string): Promise<GeocodeResponse> {
    const { data } = await http.post<GeocodeResponse>('/places/geocode', { address });
    return data;
  },

  async reverseGeocode(latitude: number, longitude: number): Promise<ReverseGeocodeResponse> {
    const { data } = await http.post<ReverseGeocodeResponse>('/places/geocode/reverse', {
      latitude,
      longitude,
    });
    return data;
  },
};

export async function getOccurrencesByCoordinates(lat: number, lng: number): Promise<Occurrence[]> {
  const res = await apiClient.getHotspots({ latitude: lat, longitude: lng });
  return res.data;
}

export function getPlaceSuggestions(input: string): Promise<AutocompleteResponse> {
  return apiClient.autocomplete(input);
}

export function geocodeAddress(address: string): Promise<GeocodeResponse> {
  return apiClient.geocode(address);
}

export function reverseGeocodeCoordinates(
  latitude: number,
  longitude: number,
): Promise<ReverseGeocodeResponse> {
  return apiClient.reverseGeocode(latitude, longitude);
}
