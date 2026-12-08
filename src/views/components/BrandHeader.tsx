import { Image, Text, View } from 'react-native';

// The FixIt logo (it already shows the name) with a short line under it.
export default function BrandHeader({ subtitle }: { subtitle: string }) {
  return (
    <View className="mb-6 mt-4 items-center">
      <Image
        source={require('../../../assets/images/logo.png')}
        className="h-40 w-36"
        resizeMode="contain"
        accessibilityLabel="FixIt"
      />
      <Text className="mt-2 text-sm text-ink-muted">{subtitle}</Text>
    </View>
  );
}
