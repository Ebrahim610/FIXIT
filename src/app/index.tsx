import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';
import { colors } from '@/views/theme/tokens';

// First screen: waits until we know who is signed in, then sends them to the right place.
export default function Index() {
  const status = useSessionStore((s) => s.status);
  const role = useSessionStore((s) => s.profile?.role);

  if (status === 'loading') {
    return (
      <View className="flex-1 items-center justify-center bg-bone">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }
  if (status === 'signedOut') return <Redirect href="/login" />;
  if (role === 'admin') return <Redirect href="/admin" />;
  return <Redirect href={role === 'technician' ? '/dashboard' : '/home'} />;
}
