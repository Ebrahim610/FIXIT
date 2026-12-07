// VIEW: full-screen photo viewer. Swipe left and right between the photos; tap ✕ or Back to close.
import { Ionicons } from '@expo/vector-icons';
import { FlatList, Image, Modal, Pressable, Text, useWindowDimensions, View } from 'react-native';
import { useState } from 'react';

type PhotoViewerProps = {
  uris: string[];
  startIndex: number | null; // null = closed
  onClose: () => void;
};

export default function PhotoViewer({ uris, startIndex, onClose }: PhotoViewerProps) {
  const { width, height } = useWindowDimensions();
  const [current, setCurrent] = useState(0);

  return (
    <Modal
      visible={startIndex !== null}
      transparent
      animationType="fade"
      onRequestClose={onClose} // Android back button
      onShow={() => setCurrent(startIndex ?? 0)}>
      <View className="flex-1 bg-black">
        <FlatList
          data={uris}
          keyExtractor={(uri) => uri}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          initialScrollIndex={startIndex ?? 0}
          getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
          onMomentumScrollEnd={(e) => setCurrent(Math.round(e.nativeEvent.contentOffset.x / width))}
          renderItem={({ item }) => (
            <View style={{ width, height }} className="items-center justify-center">
              <Image source={{ uri: item }} style={{ width, height: height * 0.8 }} resizeMode="contain" />
            </View>
          )}
        />

        <Pressable
          onPress={onClose}
          accessibilityLabel="Close photo"
          className="absolute right-4 top-12 h-10 w-10 items-center justify-center rounded-full bg-white/20">
          <Ionicons name="close" size={26} color="white" />
        </Pressable>

        {uris.length > 1 ? (
          <Text className="absolute bottom-12 self-center text-sm text-white">
            {current + 1} / {uris.length}
          </Text>
        ) : null}
      </View>
    </Modal>
  );
}
