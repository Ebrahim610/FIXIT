import { Ionicons } from '@expo/vector-icons';
import { Text, View } from 'react-native';
import { colors } from '@/views/theme/tokens';

type EmptyStateProps = {
  title: string;
  message?: string;
  icon?: keyof typeof Ionicons.glyphMap;
};

export function EmptyState({ title, message, icon = 'file-tray-outline' }: EmptyStateProps) {
  return (
    <View className="items-center py-10">
      <Ionicons name={icon} size={44} color={colors.border} />
      <Text className="mt-2 text-base font-semibold text-ink-soft">{title}</Text>
      {message ? <Text className="mt-1 text-center text-sm text-ink-muted">{message}</Text> : null}
    </View>
  );
}

export function ErrorBanner({ message }: { message: string }) {
  return (
    <View className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3">
      <Text className="text-sm text-rose-700">{message}</Text>
    </View>
  );
}

// Offline and waiting changes (bonus 1): yellow while offline, so it does not look like an error.
export function SyncBanner({ message, offline }: { message: string; offline: boolean }) {
  return (
    <View className="mb-3 flex-row items-center rounded-xl border border-amber-200 bg-amber-50 p-3">
      <Ionicons name={offline ? 'cloud-offline-outline' : 'cloud-upload-outline'} size={18} color="#92400e" />
      <Text className="ml-2 flex-1 text-sm text-amber-800">{message}</Text>
    </View>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <View className="mb-3 rounded-xl border border-brand-light bg-brand-light p-3">
      <Text className="text-sm text-brand-dark">{message}</Text>
    </View>
  );
}
