// VIEW: Job Details (technician). Only shows the job; all state and logic is in useJobDetailsViewModel.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import BackButton from '@/views/components/BackButton';
import Card from '@/views/components/Card';
import Chip from '@/views/components/Chip';
import InfoRow from '@/views/components/InfoRow';
import Input from '@/views/components/Input';
import LocationMap from '@/views/components/LocationMap';
import RequestPhotos from '@/views/components/RequestPhotos';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import { EmptyState, ErrorBanner, SuccessBanner } from '@/views/components/StateViews';
import StatusBadge from '@/views/components/StatusBadge';
import { REJECT_REASONS, useJobDetailsViewModel } from '@/viewmodels/useJobDetailsViewModel';

export default function JobDetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useJobDetailsViewModel(id);
  const job = vm.job;
  const busy = vm.state.kind === 'loading';

  if (!job) {
    return (
      <Screen>
        <BackButton />
        <EmptyState title="Job not found" icon="alert-circle-outline" />
      </Screen>
    );
  }

  const handleDecline = async () => {
    if (await vm.decline()) router.replace('/dashboard');
  };

  return (
    <Screen>
      <BackButton label="Dashboard" />

      <View className="flex-row items-center justify-between">
        <Text className="text-2xl font-bold text-ink">{job.service}</Text>
        <StatusBadge status={job.status} />
      </View>
      <Text className="mt-1 text-sm text-ink-muted">Customer: {job.customerName}</Text>
      {vm.canCall ? <AppButton title="Call the customer" variant="secondary" onPress={vm.callCustomer} className="mt-3" /> : null}

      {vm.state.kind === 'success' ? <View className="mt-4"><SuccessBanner message={vm.state.message} /></View> : null}
      {vm.state.kind === 'error' ? <View className="mt-4"><ErrorBanner message={vm.state.message} /></View> : null}

      <Card className="mt-4">
        <InfoRow icon="calendar-outline" text={`${job.date}, ${job.time}`} />
        <InfoRow icon="location-outline" text={job.address} />
        {vm.distance ? <InfoRow icon="navigate-outline" text={vm.distance} /> : null}
        <Text className="mt-1 text-sm text-ink-soft">{job.description}</Text>
        {job.photoUrls.length > 0 ? (
          <View className="mt-3">
            <RequestPhotos stored={job.photoUrls} />
          </View>
        ) : null}
      </Card>

      <View className="mt-3">
        <LocationMap point={vm.mapPoint} title={job.address} />
        {vm.pointFromAddress ? (
          <Text className="mt-1 text-xs text-ink-muted">Place found from the address, so it may be a little off.</Text>
        ) : null}
        {vm.canGetDirections ? (
          <AppButton title="Get directions" variant="secondary" onPress={vm.openDirections} className="mt-2" />
        ) : null}
      </View>

      {vm.canSendEstimate ? (
        <>
          <SectionTitle title="Send an estimate" />
          <Input label="Price (EGP)" value={vm.price} onChangeText={vm.setPrice} keyboardType="numeric" placeholder="e.g. 300" error={vm.errors.price} />
          <Input label="Estimated hours" value={vm.hours} onChangeText={vm.setHours} keyboardType="numeric" placeholder="e.g. 2" error={vm.errors.hours} />
          <AppButton title={busy ? 'Sending…' : 'Accept and send estimate'} onPress={vm.submitEstimate} disabled={busy} />

          {vm.declining ? (
            <Card className="mt-4">
              <Text className="mb-2 font-bold text-ink">Why are you declining?</Text>
              <View className="flex-row flex-wrap">
                {REJECT_REASONS.map((r) => (
                  <Chip key={r} label={r} selected={vm.rejectReason === r} onPress={() => vm.setRejectReason(r)} />
                ))}
              </View>
              <AppButton title="Confirm decline" variant="danger" onPress={handleDecline} disabled={!vm.rejectReason || busy} />
            </Card>
          ) : (
            <AppButton title="Decline request" variant="ghost" onPress={vm.startDeclining} className="mt-3" />
          )}
        </>
      ) : null}

      {job.estimate && job.status !== 'pending' ? (
        <Card className="mt-4 border-accent/30 bg-accent-light">
          <Text className="text-xs font-semibold uppercase text-accent-dark">Your estimate</Text>
          <Text className="text-xl font-bold text-ink">{job.estimate.price} EGP · {job.estimate.hours} h</Text>
          <Text className="text-sm text-ink-soft">
            {job.estimate.decision === 'waiting' ? 'Waiting for the customer to approve.' : `Customer ${job.estimate.decision} it.`}
          </Text>
        </Card>
      ) : null}

      {vm.nextLabel ? <AppButton title={vm.nextLabel} onPress={vm.goToNextStep} disabled={busy} className="mt-4" /> : null}
    </Screen>
  );
}
