// MODEL (rule): which part of the map to show so that every point fits. Pure, so it is unit tested.
import { GeoPoint } from '@/models/entities/ServiceRequest';

export type MapRegion = GeoPoint & { latitudeDelta: number; longitudeDelta: number };

export const CAIRO: GeoPoint = { latitude: 30.0444, longitude: 31.2357 };
const MIN_DELTA = 0.02; // about 2 km: the closest zoom
const PADDING = 1.4; // leave some space around the outer pins

export function regionFor(points: GeoPoint[]): MapRegion {
  if (points.length === 0) return { ...CAIRO, latitudeDelta: 0.2, longitudeDelta: 0.2 };

  const lats = points.map((p) => p.latitude);
  const lons = points.map((p) => p.longitude);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLon = Math.min(...lons);
  const maxLon = Math.max(...lons);

  return {
    latitude: (minLat + maxLat) / 2,
    longitude: (minLon + maxLon) / 2,
    latitudeDelta: Math.max((maxLat - minLat) * PADDING, MIN_DELTA),
    longitudeDelta: Math.max((maxLon - minLon) * PADDING, MIN_DELTA),
  };
}
