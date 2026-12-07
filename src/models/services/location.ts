// MODEL (device service): the phone's GPS through expo-location (device feature).
// Asks for permission first; the screens never call expo-location themselves.
import * as Location from 'expo-location';
import { GeoPoint } from '@/models/entities/ServiceRequest';

export const LOCATION_DENIED = 'LOCATION_DENIED';

export async function getCurrentLocation(): Promise<GeoPoint> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error(LOCATION_DENIED);

  // a recent saved position is instant; otherwise ask the GPS for a new one
  const last = await Location.getLastKnownPositionAsync({ maxAge: 5 * 60 * 1000 });
  const position = last ?? (await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }));
  return { latitude: position.coords.latitude, longitude: position.coords.longitude };
}

// Turns a typed address into a point on the map (geocoding), for requests saved without GPS.
// Answers null when permission is refused or the phone cannot find the address.
export async function addressToPoint(address: string): Promise<GeoPoint | null> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return null;
  // the app is used in Egypt: adding the country helps the phone find short addresses
  const query = /egypt/i.test(address) ? address : `${address}, Egypt`;
  const results = await Location.geocodeAsync(query);
  if (results.length === 0) return null;
  return { latitude: results[0].latitude, longitude: results[0].longitude };
}
