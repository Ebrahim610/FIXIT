// VIEW: a small Google Map with one pin, e.g. where a job is. When the place is unknown it says so.
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { Platform, Text, View } from 'react-native';
import { GeoPoint } from '@/models/entities/ServiceRequest';
import { regionFor } from '@/models/rules/mapRegion';

type LocationMapProps = { point: GeoPoint | null; title: string; height?: number };

export default function LocationMap({ point, title, height = 140 }: LocationMapProps) {
  if (!point) {
    return (
      <View className="items-center justify-center rounded-2xl bg-sand" style={{ height: 60 }}>
        <Text className="text-sm text-ink-muted">No map location for this address.</Text>
      </View>
    );
  }

  return (
    <View className="overflow-hidden rounded-2xl" style={{ height }}>
      <MapView
        style={{ flex: 1 }}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        initialRegion={regionFor([point])}
        scrollEnabled={false}
        zoomEnabled={false}>
        <Marker coordinate={point} title={title} />
      </MapView>
    </View>
  );
}
