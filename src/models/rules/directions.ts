// MODEL rule: the link that opens directions in Google Maps (the app, or the website).
// No key is needed. The point is used when we have it; otherwise Maps searches the address.
import { GeoPoint } from '@/models/entities/ServiceRequest';

export function directionsUrl(destination: GeoPoint | null, address: string) {
  const target = destination ? `${destination.latitude},${destination.longitude}` : address;
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`;
}
