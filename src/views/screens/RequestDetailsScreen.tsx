// VIEW: Request Details & Tracking. Shows one request; actions come from useRequestDetailsViewModel.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ActivityIndicator, Image, Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import BackButton from '@/views/components/BackButton';
import Card from '@/views/components/Card';
import Chip from '@/views/components/Chip';
import InfoRow from '@/views/components/InfoRow';
import Input from '@/views/components/Input';
import RequestPhotos from '@/views/components/RequestPhotos';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import { EmptyState, ErrorBanner, SuccessBanner } from '@/views/components/StateViews';
import StatusBadge from '@/views/components/StatusBadge';
import Timeline from '@/views/components/Timeline';
import { REPORT_REASONS, useRequestDetailsViewModel } from '@/viewmodels/useRequestDetailsViewModel';

export default function RequestDetailsScreen() {
  const router = useRouter();
  const { id, created } = useLocalSearchParams<{ id: string; created?: string }>();
  const vm = useRequestDetailsViewModel(id);
  const request = vm.request;

  if (!request) {
    return (
      <Screen>
        <BackButton />
        {vm.loading ? <ActivityIndicator className="mt-10" /> : <EmptyState title="Request not found" icon="alert-circle-outline" />}
      </Screen>
    );
  }

  const estimate = request.estimate;

  return (
    <Screen>
      <BackButton />
      {created === '1' ? <SuccessBanner message="Request sent! A technician will respond soon." /> : null}
      {vm.syncError ? <ErrorBanner message={vm.syncError} /> : null}
      {vm.actionError ? <ErrorBanner message={vm.actionError} /> : null}

      <View className="flex-row items-center justify-between">
        <Text className="text-2xl font-bold text-ink">{request.service}</Text>
        <StatusBadge status={request.status} />
      </View>
      <Text className="mt-1 text-sm text-ink-muted">
        {request.technicianName ? `With ${request.technicianName}` : 'Waiting for a technician'}
      </Text>

      <Card className="mt-4">
        <InfoRow icon="calendar-outline" text={`${request.date}, ${request.time}`} />
        <InfoRow icon="location-outline" text={request.address} />
        <Text className="mt-1 text-sm text-ink-soft">{request.description}</Text>
        {request.photoUrls.length > 0 ? (
          <View className="mt-3"><RequestPhotos stored={request.photoUrls} /></View>
        ) : null}
      </Card>

      {estimate ? (
        <Card className="mt-3 border-accent/30 bg-accent-light">
          <Text className="text-xs font-semibold uppercase text-accent-dark">Estimate</Text>
          <Text className="mt-1 text-xl font-bold text-ink">{estimate.price} EGP</Text>
          <Text className="text-sm text-ink-soft">About {estimate.hours} hour(s) of work</Text>
          {estimate.decision === 'waiting' ? (
            <View className="mt-3 flex-row">
              <AppButton title="Approve" onPress={vm.approveEstimate} className="mr-2 flex-1" />
              <AppButton title="Decline" variant="danger" onPress={vm.declineEstimate} className="flex-1" />
            </View>
          ) : (
            <Text className="mt-2 text-sm font-semibold text-ink-soft">
              You {estimate.decision} this estimate.
            </Text>
          )}
        </Card>
      ) : null}

      {request.status !== 'cancelled' ? (
        <>
          <SectionTitle title="Progress" />
          <Timeline status={request.status} />
        </>
      ) : null}

      {vm.isActive ? (
        <AppButton title="Open address in Google Maps" variant="secondary" onPress={vm.openInMaps} className="mt-4" />
      ) : null}

      <SectionTitle title="Helpful videos" />
      {vm.videosLoading ? (
        <ActivityIndicator className="my-4" />
      ) : vm.videosError ? (
        <View>
          <ErrorBanner message={vm.videosError} />
          <AppButton title="Try again" variant="secondary" onPress={vm.reloadVideos} />
        </View>
      ) : vm.videos.length === 0 ? (
        <Text className="text-sm text-ink-muted">No videos found for this service.</Text>
      ) : (
        vm.videos.map((video) => (
          <Card key={video.id} onPress={() => vm.openVideo(video.id)} className="mb-2 flex-row items-center">
            <Image source={{ uri: video.thumbnailUrl }} style={{ width: 96, height: 54, borderRadius: 8 }} />
            <View className="ml-3 flex-1">
              <Text className="text-sm font-semibold text-ink" numberOfLines={2}>{video.title}</Text>
              <Text className="text-xs text-ink-muted">{video.channel}</Text>
            </View>
          </Card>
        ))
      )}

      {vm.canCancel ? (
        <AppButton title="Cancel request" variant="danger" onPress={vm.cancel} className="mt-4" />
      ) : null}

      {request.status === 'completed' ? (
        <View className="mt-4">
          {!request.reviewed ? (
            <AppButton title="Rate the technician" onPress={() => router.push(`/review/${request.id}`)} />
          ) : (
            <Text className="text-center text-sm text-ink-muted">Thanks, you already reviewed this job.</Text>
          )}

          {request.disputed && request.disputeOutcome ? (
            <Card className="mt-3">
              <Text className="text-xs font-semibold uppercase text-ink-muted">Your report was closed</Text>
              <Text className="text-sm text-ink-soft">{request.disputeOutcome}</Text>
            </Card>
          ) : request.disputed ? (
            <Text className="mt-3 text-center text-sm font-semibold text-accent-dark">
              Your report was sent to the FixIt team.
            </Text>
          ) : vm.showReport ? (
            <Card className="mt-3">
              <Text className="mb-2 font-bold text-ink">Report a problem</Text>
              <View className="flex-row flex-wrap">
                {REPORT_REASONS.map((r) => (
                  <Chip key={r} label={r} selected={vm.reason === r} onPress={() => vm.setReason(r)} />
                ))}
              </View>
              {vm.reportErrors.reason ? <Text className="mb-2 text-xs text-rose-600">{vm.reportErrors.reason}</Text> : null}
              <Input
                label="Details"
                value={vm.details}
                onChangeText={vm.setDetails}
                placeholder="Tell us what happened"
                multiline
                maxLength={500}
                error={vm.reportErrors.details}
              />
              <AppButton title="Submit report" onPress={vm.submitReport} />
            </Card>
          ) : (
            <AppButton title="Report a problem" variant="ghost" onPress={vm.openReport} className="mt-2" />
          )}
        </View>
      ) : null}
    </Screen>
  );
}
