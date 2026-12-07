import { useRouter } from 'expo-router';
import { Switch, Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import Card from '@/views/components/Card';
import Input from '@/views/components/Input';
import ReviewCard from '@/views/components/ReviewCard';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import { ErrorBanner, SyncBanner } from '@/views/components/StateViews';
import StatusBadge from '@/views/components/StatusBadge';
import { colors } from '@/views/theme/tokens';
import { useDashboardViewModel } from '@/viewmodels/useDashboardViewModel';

export default function DashboardScreen() {
  const router = useRouter();
  const vm = useDashboardViewModel();
  const reviewsVm = vm.reviews;
  const { newRequests, activeJobs, completedJobs } = vm;

  // the route guard in _layout.tsx moves to the login screen once signed out
  const handleLogout = () => {
    vm.signOut();
  };

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-sm text-ink-muted">Technician dashboard</Text>
          <Text className="text-2xl font-bold text-ink">{vm.name}</Text>
        </View>
        <AppButton title="Log out" variant="ghost" onPress={handleLogout} />
      </View>

      {vm.syncMessage ? (
        <View className="mt-3">
          <SyncBanner message={vm.syncMessage} offline={!vm.online} />
        </View>
      ) : null}

      <Card className="mt-4 flex-row items-center justify-between">
        <View>
          <Text className="text-base font-semibold text-ink">Available for work</Text>
          <Text className="text-xs text-ink-muted">{vm.available ? 'Customers can request you' : 'You are hidden from search'}</Text>
        </View>
        <Switch
          value={vm.available}
          onValueChange={vm.toggleAvailable}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </Card>
      {vm.availabilityError ? <ErrorBanner message={vm.availabilityError} /> : null}

      <View className="mt-3 flex-row rounded-3xl bg-brand py-4">
        <View className="flex-1 items-center">
          <Text className="text-xl font-bold text-white">{vm.rating}</Text>
          <Text className="text-xs text-brand-light">Rating</Text>
        </View>
        <View className="w-px bg-white/30" />
        <View className="flex-1 items-center">
          <Text className="text-xl font-bold text-white">{activeJobs.length}</Text>
          <Text className="text-xs text-brand-light">Active</Text>
        </View>
        <View className="w-px bg-white/30" />
        <View className="flex-1 items-center">
          <Text className="text-xl font-bold text-white">{vm.jobsDone}</Text>
          <Text className="text-xs text-brand-light">Jobs done</Text>
        </View>
      </View>

      <AppButton title="Edit profile" variant="secondary" onPress={() => router.push('/tech/profile')} className="mt-3" />
      <AppButton
        title={vm.refreshing ? 'Refreshing…' : 'Refresh jobs'}
        variant="secondary"
        onPress={vm.refresh}
        disabled={vm.refreshing}
        className="mt-3"
      />

      <SectionTitle title={`New requests (${newRequests.length})`} />
      {newRequests.length === 0 ? <Text className="text-sm text-ink-muted">No new requests right now.</Text> : null}
      {newRequests.map((job) => (
        <Card key={job.id} onPress={() => router.push(`/tech/jobs/${job.id}`)} className="mb-3">
          <Text className="font-bold text-ink">{job.service} · {job.customerName}</Text>
          <Text className="mb-2 text-sm text-ink-muted">{job.date}, {job.time}</Text>
          {vm.jobDistance(job) ? <Text className="mb-1 text-xs font-semibold text-brand">{vm.jobDistance(job)}</Text> : null}
          <Text className="text-sm text-ink-soft" numberOfLines={2}>{job.description}</Text>
        </Card>
      ))}

      <SectionTitle title="Active jobs" />
      {activeJobs.length === 0 ? <Text className="text-sm text-ink-muted">No active jobs.</Text> : null}
      {activeJobs.map((job) => (
        <Card key={job.id} onPress={() => router.push(`/tech/jobs/${job.id}`)} className="mb-3">
          <Text className="font-bold text-ink">{job.service} · {job.customerName}</Text>
          <Text className="mb-2 text-sm text-ink-muted">{job.date}, {job.time}</Text>
          {vm.jobDistance(job) ? <Text className="mb-2 text-xs font-semibold text-brand">{vm.jobDistance(job)}</Text> : null}
          <StatusBadge status={job.status} />
        </Card>
      ))}

      <SectionTitle title={`Completed jobs (${completedJobs.length})`} />
      {completedJobs.length === 0 ? <Text className="text-sm text-ink-muted">No completed jobs yet.</Text> : null}
      {completedJobs.length > 0 ? (
        <Text className="mb-2 text-sm text-ink-soft">Earned from these jobs: {vm.earned} EGP</Text>
      ) : null}
      {completedJobs.map((job) => (
        <Card key={job.id} onPress={() => router.push(`/tech/jobs/${job.id}`)} className="mb-3">
          <View className="flex-row items-center justify-between">
            <Text className="font-bold text-ink">{job.service} · {job.customerName}</Text>
            {job.estimate ? <Text className="font-semibold text-ink">{job.estimate.price} EGP</Text> : null}
          </View>
          <Text className="text-sm text-ink-muted">{job.date}, {job.time}</Text>
          <Text className="text-xs text-ink-faint">{job.reviewed ? 'Reviewed by the customer' : 'No review yet'}</Text>
        </Card>
      ))}

      <SectionTitle title="Customer reviews" />
      {reviewsVm.state.kind === 'error' ? <ErrorBanner message={reviewsVm.state.message} /> : null}
      {reviewsVm.reviews.length === 0 && reviewsVm.state.kind !== 'loading' ? (
        <Text className="text-sm text-ink-muted">No reviews yet.</Text>
      ) : null}
      {reviewsVm.reviews.map((review) => (
        <ReviewCard key={review.id} review={review} replyLabel="Your reply">
          {review.reply ? null : reviewsVm.replyingTo === review.id ? (
            <View className="mt-2">
              <Input
                label="Your reply"
                value={reviewsVm.replyText}
                onChangeText={reviewsVm.setReplyText}
                placeholder="Thank the customer or answer them"
                multiline
                error={reviewsVm.replyError}
              />
              <View className="flex-row">
                <AppButton title="Cancel" variant="ghost" onPress={reviewsVm.cancelReply} className="mr-2 flex-1" />
                <AppButton
                  title={reviewsVm.sendingReply ? 'Sending…' : 'Send reply'}
                  onPress={reviewsVm.sendReply}
                  disabled={reviewsVm.sendingReply}
                  className="flex-1"
                />
              </View>
            </View>
          ) : (
            <AppButton title="Reply" variant="ghost" onPress={() => reviewsVm.startReply(review.id)} className="self-start" />
          )}
        </ReviewCard>
      ))}
    </Screen>
  );
}
