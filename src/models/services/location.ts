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
