import { FetchRouteParams, FetchRouteResult, TravelMode } from '@types';
import { LatLng } from 'react-native-maps';

const OSRM_BASE_URL = 'https://router.project-osrm.org';

export async function fetchRouteOSRM({
  origin,
  destination,
  travelMode,
  signal,
}: FetchRouteParams): Promise<FetchRouteResult> {
  const profile = mapTravelModeToOsrmProfile(travelMode);

  const coords = `${toLon(origin)},${toLat(origin)};${toLon(destination)},${toLat(destination)}`;
  const query = new URLSearchParams({
    overview: 'full',
    geometries: 'polyline6',
    alternatives: 'false',
    steps: 'false',
    annotations: 'false',
  });

  const url = `${OSRM_BASE_URL}/route/v1/${profile}/${coords}?${query.toString()}`;

  const res = await fetch(url, { signal });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`OSRM request failed (${res.status}): ${text || res.statusText}`);
  }

  const data = (await res.json()) as any;
  if (!data || data.code !== 'Ok' || !Array.isArray(data.routes) || !data.routes[0]) {
    throw new Error(`OSRM response invalid: ${JSON.stringify(data)}`);
  }

  const route = data.routes[0];
  const geometry: string | undefined = route.geometry;
  const distanceMeters: number | undefined = route.distance;
  const durationSeconds: number | undefined = route.duration;

  const coordsDecoded = geometry ? decodePolyline6(geometry) : [];
  if (coordsDecoded.length === 0) {
    throw new Error('OSRM returned empty geometry');
  }

  return {
    coords: coordsDecoded,
    distanceMeters,
    durationSeconds,
  };
}

function mapTravelModeToOsrmProfile(mode: TravelMode): 'driving' | 'walking' {
  switch (mode) {
    case 'car':
    case 'motorbike':
      return 'driving';
    case 'walk':
      return 'walking';
    default:
      return 'driving';
  }
}

function toLat(p: { latitude: number }): number {
  return Number(p.latitude);
}

function toLon(p: { longitude: number }): number {
  return Number(p.longitude);
}

export function decodePolyline6(encoded: string): LatLng[] {
  const result: LatLng[] = [];
  let index = 0;
  const len = encoded.length;
  let lat = 0;
  let lng = 0;

  while (index < len) {
    let b: number;
    let shift = 0;
    let resultLat = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      resultLat |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlat = resultLat & 1 ? ~(resultLat >> 1) : resultLat >> 1;
    lat += dlat;

    shift = 0;
    let resultLng = 0;

    do {
      b = encoded.charCodeAt(index++) - 63;
      resultLng |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);

    const dlng = resultLng & 1 ? ~(resultLng >> 1) : resultLng >> 1;
    lng += dlng;

    result.push({ latitude: lat * 1e-6, longitude: lng * 1e-6 });
  }

  return result;
}
