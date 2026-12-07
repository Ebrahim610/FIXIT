// VIEW: Admin (UC-19). Only shows the reported requests; all state and logic is in useAdminViewModel.
import { Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import Card from '@/views/components/Card';
import Input from '@/views/components/Input';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import { EmptyState, ErrorBanner, SuccessBanner } from '@/views/components/StateViews';
import StatusBadge from '@/views/components/StatusBadge';
import { useAdminViewModel } from '@/viewmodels/useAdminViewModel';

export default function AdminScreen() {
  const vm = useAdminViewModel();
  const sending = vm.state.kind === 'loading';

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-sm text-ink-muted">Administrator</Text>
          <Text className="text-2xl font-bold text-ink">{vm.name}</Text>
        </View>
        {/* the route guard in _layout.tsx moves to the login screen once signed out */}
        <AppButton title="Log out" variant="ghost" onPress={vm.signOut} />
      </View>

      <AppButton
        title={vm.refreshing ? 'Refreshing…' : 'Refresh reports'}
        variant="secondary"
        onPress={vm.refresh}
        disabled={vm.refreshing}
        className="mt-3"
      />
      {vm.syncError ? <ErrorBanner message={vm.syncError} /> : null}
      {vm.state.kind === 'success' ? <SuccessBanner message={vm.state.message} /> : null}

      <SectionTitle title={`Reported requests (${vm.openCount} open)`} />
      {vm.reports.length === 0 ? (
        <EmptyState title="No reports" message="When a customer reports a problem with a job, it shows here." icon="shield-checkmark-outline" />
      ) : null}

      {vm.reports.map((r) => (
        <Card key={r.id} className="mb-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-bold text-ink">{r.service}</Text>
            <StatusBadge status={r.status} />
          </View>
          <Text className="text-sm text-ink-muted">
            {r.customerName} → {r.technicianName ?? 'no technician'} · {r.date}
          </Text>
          <Text className="mt-2 text-sm font-semibold text-accent-dark">{r.disputeReason ?? 'Problem reported'}</Text>
          {r.disputeDetails ? <Text className="text-sm text-ink-soft">{r.disputeDetails}</Text> : null}

          {!vm.isOpen(r) ? (
            <View className="mt-2 rounded-lg bg-sand p-2">
              <Text className="text-xs font-semibold text-ink-soft">Closed · outcome</Text>
              <Text className="text-sm text-ink-soft">{r.disputeOutcome}</Text>
            </View>
          ) : vm.closingId === r.id ? (
            <View className="mt-2">
              <Input
                label="Outcome"
                value={vm.outcome}
                onChangeText={vm.setOutcome}
                placeholder="What was decided, e.g. a refund or a free repeat visit"
                multiline
                error={vm.outcomeError}
              />
              <View className="flex-row">
                <AppButton title="Cancel" variant="ghost" onPress={vm.cancelClosing} className="mr-2 flex-1" />
                <AppButton title={sending ? 'Closing…' : 'Close report'} onPress={vm.submit} disabled={sending} className="flex-1" />
              </View>
            </View>
          ) : (
            <AppButton title="Write outcome" variant="ghost" onPress={() => vm.startClosing(r.id)} className="self-start" />
          )}
        </Card>
      ))}
    </Screen>
  );
}
