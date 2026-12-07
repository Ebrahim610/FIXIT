import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, Text, View } from 'react-native';
import { colors } from '@/views/theme/tokens';

type PhotoGridProps = {
  count?: number; // placeholder tiles (screens that only know how many photos there are)
  uris?: string[]; // real photos: a file on the phone or a Supabase Storage URL
  max?: number;
  onAdd?: () => void;
  onRemove?: (index: number) => void;
  onOpen?: (index: number) => void; // tap a photo to see it full screen
};

export default function PhotoGrid({ count = 0, uris, max = 4, onAdd, onRemove, onOpen }: PhotoGridProps) {
  const total = uris ? uris.length : count;
  const tiles = [];
  for (let i = 0; i < total; i++) {
    tiles.push(
      <Pressable
        key={uris ? uris[i] : i}
        onPress={() => (onRemove ? onRemove(i) : onOpen && onOpen(i))}
        accessibilityLabel={onRemove ? `Remove photo ${i + 1}` : onOpen ? `Open photo ${i + 1}` : `Photo ${i + 1}`}
        className="mr-2 mb-2 h-20 w-20 items-center justify-center overflow-hidden rounded-xl bg-brand-light">
        {uris ? (
          <Image source={{ uri: uris[i] }} style={{ width: 80, height: 80 }} />
        ) : (
          <Ionicons name="image-outline" size={26} color={colors.primary} />
        )}
        {onRemove ? (
          <View className="absolute bottom-0 left-0 right-0 bg-black/50 py-0.5">
            <Text className="text-center text-xs text-white">remove</Text>
          </View>
        ) : null}
      </Pressable>
    );
  }
  return (
    <View className="flex-row flex-wrap">
      {tiles}
      {onAdd && total < max ? (
        <Pressable
          onPress={onAdd}
          accessibilityLabel="Add a photo"
          className="mb-2 h-20 w-20 items-center justify-center rounded-xl border border-dashed border-ink-faint">
          <Ionicons name="add" size={26} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}
