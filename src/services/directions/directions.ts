import {
  Candidate,
  FetchRouteGoogleArgs,
  Occurrence,
  Place,
  RiskOptions,
  type TravelMode,
} from '@types';
import type { LatLng } from 'react-native-maps';

const GOOGLE_MAPS_API_KEY = process.env.EXPO_PUBLIC_GOOGLE_MAPS_API_KEY;

function toGoogleMode(mode: TravelMode): 'driving' | 'walking' | 'bicycling' | 'transit' {
  if (mode === 'walk') return 'walking';

  return 'driving';
}

function decodePolyline(str: string): LatLng[] {
  let index = 0;
  const len = str.length;
  let lat = 0;
  let lng = 0;
  const coordinates: LatLng[] = [];

  while (index < len) {
    let b;
    let shift = 0;
    let result = 0;

    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += dlat;

    shift = 0;
    result = 0;

    do {
      b = str.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    const dlng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += dlng;

    coordinates.push({ latitude: lat / 1e5, longitude: lng / 1e5 });
  }

  return coordinates;
}

function haversine(a: LatLng, b: LatLng): number {
  const toRad = (v: number) => (v * Math.PI) / 180;
  const R = 6371000;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);

  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2;

  return 2 * R * Math.asin(Math.sqrt(h));
}

function pointToSegmentDistanceMeters(p: LatLng, a: LatLng, b: LatLng): number {
  const mPerDegLat = 111132;
  const mPerDegLon = 111320 * Math.cos((a.latitude * Math.PI) / 180);

  const ax = 0;
  const ay = 0;
  const bx = (b.longitude - a.longitude) * mPerDegLon;
  const by = (b.latitude - a.latitude) * mPerDegLat;
  const px = (p.longitude - a.longitude) * mPerDegLon;
  const py = (p.latitude - a.latitude) * mPerDegLat;

  const ab2 = bx * bx + by * by || 1;
  let t = ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ab2;
  t = Math.max(0, Math.min(1, t));

  const cx = ax + t * (bx - ax);
  const cy = ay + t * (by - ay);

  const dx = px - cx;
  const dy = py - cy;

  return Math.sqrt(dx * dx + dy * dy);
}

export function pointToPolylineDistanceMeters(p: LatLng, line: LatLng[]): number {
  if (!line || line.length < 2) return Infinity;
  let best = Infinity;
  for (let i = 0; i < line.length - 1; i++) {
    const d = pointToSegmentDistanceMeters(p, line[i], line[i + 1]);
    if (d < best) best = d;
  }
  return best;
}

function samplePolyline(coords: LatLng[], everyMeters: number): LatLng[] {
  if (!coords.length) return [];
  const out: LatLng[] = [coords[0]];
  let acc = 0;
  for (let i = 1; i < coords.length; i++) {
    const d = haversine(coords[i - 1], coords[i]);
    acc += d;
    if (acc >= everyMeters) {
      out.push(coords[i]);
      acc = 0;
    }
  }
  if (out[out.length - 1] !== coords[coords.length - 1]) {
    out.push(coords[coords.length - 1]);
  }
  return out;
}

async function loadOccurrencesCorridor(
  origin: Place,
  destination: Place,
  points = 5,
  signal?: AbortSignal,
): Promise<Occurrence[]> {
  const { getOccurrencesHotspotsData } = await import('@services');

  const res: Record<string, Occurrence> = {};

  //const latStep = (destination.latitude - origin.latitude) / (points + 1);
  //const lonStep = (destination.longitude - origin.longitude) / (points + 1);

  const calls: Promise<Occurrence[]>[] = [];
  for (let i = 0; i <= points + 1; i++) {
    //const lat = origin.latitude + i * latStep;
    //const lng = origin.longitude + i * lonStep;

    //calls.push(getOccurrencesHotspotsData(lat, lng, { signal }));

    calls.push(
      getOccurrencesHotspotsData({
        timeout: 20000,
        signal,
      }),
    );
  }

  const batches = await Promise.allSettled(calls);
  for (const b of batches) {
    if (b.status === 'fulfilled') {
      for (const o of b.value) res[String((o as any).id)] = o;
    }
  }
  return Object.values(res);
}

function computeRiskScore(
  routeSamples: LatLng[],
  occurrences: Occurrence[],
  cfg: Required<Pick<RiskOptions, 'sigmaMeters' | 'influenceRadiusMeters'>>,
): number {
  if (!occurrences.length || !routeSamples.length) return 0;

  const valid = occurrences.filter(o => (o as any).cluster >= 0);
  if (!valid.length) return 0;

  const clusterWeight = new Map<number, number>();
  for (const o of valid) {
    const id = (o as any).cluster as number;
    clusterWeight.set(id, (clusterWeight.get(id) ?? 0) + 1);
  }

  const sigma2 = cfg.sigmaMeters * cfg.sigmaMeters;
  const cutoff = cfg.influenceRadiusMeters;

  let score = 0;

  for (const p of routeSamples) {
    let local = 0;
    for (const o of valid) {
      const d = haversine(p, { latitude: (o as any).latitude, longitude: (o as any).longitude });
      if (d > cutoff) continue;
      const w = clusterWeight.get((o as any).cluster as number) ?? 1;

      local += w * Math.exp(-(d * d) / (2 * sigma2));
    }
    score += local;
  }

  return score;
}

export async function fetchRouteGoogle({
  origin,
  destination,
  travelMode,
  signal,
  occurrences,
  risk,
}: FetchRouteGoogleArgs): Promise<{
  coords: LatLng[];
  distanceMeters: number;
  durationSeconds: number;
  debug?: {
    chosenIndex: number;
    candidates: Array<{ duration: number; distance: number; risk: number; cost: number }>;
  };
}> {
  const r: Required<RiskOptions> = {
    enabled: risk?.enabled ?? true,
    sigmaMeters: risk?.sigmaMeters ?? 180,
    influenceRadiusMeters: risk?.influenceRadiusMeters ?? 600,
    sampleEveryMeters: risk?.sampleEveryMeters ?? 80,
    durationWeight: risk?.durationWeight ?? 1,
    riskWeight: risk?.riskWeight ?? 1.2,
    occurrenceSamplePoints: risk?.occurrenceSamplePoints ?? 5,
  };

  const params = new URLSearchParams({
    origin: `${origin.latitude},${origin.longitude}`,
    destination: `${destination.latitude},${destination.longitude}`,
    mode: toGoogleMode(travelMode),
    alternatives: 'true',
    departure_time: 'now',
    key: GOOGLE_MAPS_API_KEY,
  });

  const url = `https://maps.googleapis.com/maps/api/directions/json?${params.toString()}`;
  const resp = await fetch(url, { signal });

  if (!resp.ok) {
    throw new Error(`Google Directions falhou: ${resp.status} ${resp.statusText}`);
  }
  const json = await resp.json();

  if (json.status !== 'OK' || !Array.isArray(json.routes) || json.routes.length === 0) {
    const msg = json.error_message || json.status || 'Nenhuma rota retornada.';
    throw new Error(`Google Directions: ${msg}`);
  }

  let occ = occurrences ?? [];
  if (r.enabled && !occ.length) {
    occ = await loadOccurrencesCorridor(origin, destination, r.occurrenceSamplePoints, signal);
  }

  const candidates: Candidate[] = [];

  for (const route of json.routes) {
    const poly = decodePolyline(route.overview_polyline.points);

    let distance = 0;
    let duration = 0;

    for (const l of route.legs) {
      distance += l.distance?.value ?? 0;

      duration += l.duration_in_traffic?.value ?? l.duration?.value ?? 0;
    }

    const samples = samplePolyline(poly, r.sampleEveryMeters);
    const riskScore = r.enabled ? computeRiskScore(samples, occ, r) : 0;
    const cost = r.durationWeight * duration + r.riskWeight * riskScore;

    candidates.push({
      coords: poly,
      distanceMeters: distance,
      durationSeconds: duration,
      riskScore,
      cost,
    });
  }

  candidates.sort((a, b) => a.cost - b.cost);
  const best = candidates[0];

  return {
    coords: best.coords,
    distanceMeters: best.distanceMeters,
    durationSeconds: best.durationSeconds,
    debug: {
      chosenIndex: 0,
      candidates: candidates.map(c => ({
        duration: c.durationSeconds,
        distance: c.distanceMeters,
        risk: c.riskScore,
        cost: c.cost,
      })),
    },
  };
}
