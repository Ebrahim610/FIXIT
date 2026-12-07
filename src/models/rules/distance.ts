// MODEL (rule): distance between two points on Earth (the haversine formula). Pure, so it is unit tested.
import { GeoPoint } from '@/models/entities/ServiceRequest';
import { Technician } from '@/models/entities/Technician';

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Kilometres between a and b, rounded to one decimal.
export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.latitude)) * Math.cos(toRadians(b.latitude)) * Math.sin(dLon / 2) ** 2;
  const km = 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
  return Math.round(km * 10) / 10;
}

// Give every technician their distance from the customer (null when either place is unknown).
export function withDistances(technicians: Technician[], from: GeoPoint | null): Technician[] {
  return technicians.map((t) => ({
    ...t,
    distanceKm:
      from && t.latitude !== null && t.longitude !== null
        ? distanceKm(from, { latitude: t.latitude, longitude: t.longitude })
        : null,
  }));
}

// The distance as the technician reads it: "400 m away", "3.2 km away".
export function distanceLabel(km: number): string {
  if (km < 0.1) return 'Less than 100 m away';
  if (km < 1) return `${Math.round(km * 1000)} m away`;
  return `${km} km away`;
}
