// VIEW: My Requests. Shows the list from useMyRequestsViewModel, with loading, error and empty states.
import { useRouter } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import Card from '@/views/components/Card';
import Screen from '@/views/components/Screen';
import Segmented from '@/views/components/Segmented';
import { EmptyState, ErrorBanner } from '@/views/components/StateViews';
import StatusBadge from '@/views/components/StatusBadge';
import { useMyRequestsViewModel } from '@/viewmodels/useMyRequestsViewModel';

export default function MyRequestsScreen() {
  const router = useRouter();
  const vm = useMyRequestsViewModel();

  return (
    <Screen title="My requests">
      <Segmented options={['Active', 'Completed']} value={vm.tab} onChange={vm.setTab} />

      {vm.error ? (
        <View className="mt-3">
          <ErrorBanner message={vm.error} />
          <AppButton title="Try again" variant="secondary" onPress={vm.refresh} disabled={vm.loading} />
        </View>
      ) : null}

      {vm.loading && vm.visible.length === 0 ? (
        <ActivityIndicator className="mt-10" />
      ) : vm.visible.length === 0 ? (
        <EmptyState
          title={vm.tab === 'Active' ? 'No active requests' : 'Nothing completed yet'}
          message="Your requests will show up here."
        />
      ) : (
        vm.visible.map((request) => (
          <Card key={request.id} onPress={() => router.push(`/requests/${request.id}`)} className="mt-3">
            <Text className="text-base font-bold text-ink">{request.service}</Text>
            <Text className="mb-2 text-sm text-ink-muted">
              {request.technicianName ?? 'Waiting for a technician'} · {request.date}, {request.time}
            </Text>
            <StatusBadge status={request.status} />
          </Card>
        ))
      )}
    </Screen>
  );
}
