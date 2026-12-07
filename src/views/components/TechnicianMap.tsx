// VIEW: Google Map of technicians (react-native-maps). One pin per technician with a known place,
// plus the customer's blue dot. Tapping a pin's bubble opens that technician.
import MapView, { Callout, Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Platform, Text, View } from 'react-native';
import { GeoPoint } from '@/models/entities/ServiceRequest';
import { Technician } from '@/models/entities/Technician';
import { regionFor } from '@/models/rules/mapRegion';
import { colors } from '@/views/theme/tokens';

type TechnicianMapProps = {
  technicians: Technician[];
  myLocation: GeoPoint | null;
  onSelect: (technicianId: string) => void;
  height?: number;
};

export default function TechnicianMap({ technicians, myLocation, onSelect, height = 320 }: TechnicianMapProps) {
  const placed = technicians.filter((t) => t.latitude !== null && t.longitude !== null);
  const points: GeoPoint[] = placed.map((t) => ({ latitude: t.latitude!, longitude: t.longitude! }));
  if (myLocation) points.push(myLocation);

  return (
    <View className="mb-3 overflow-hidden rounded-2xl" style={{ height }}>
      <MapView
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={regionFor(points)}
        showsUserLocation={myLocation !== null}>
        {placed.map((t) => (
          <Marker
            key={t.id}
            coordinate={{ latitude: t.latitude!, longitude: t.longitude! }}
            pinColor={t.available ? colors.primary : colors.muted}>
            <Callout onPress={() => onSelect(t.id)}>
              <View style={{ width: 170 }}>
                <Text style={{ fontWeight: 'bold' }}>{t.name}</Text>
                <Text>{t.services.join(' · ')}</Text>
                <Text>
                  ★ {t.rating.toFixed(1)}
                  {t.distanceKm !== null ? ` · ${t.distanceKm.toFixed(1)} km` : ''}
                </Text>
                <Text style={{ color: colors.primary, marginTop: 4 }}>Tap to view</Text>
              </View>
            </Callout>
          </Marker>
        ))}
      </MapView>
    </View>
  );
}
