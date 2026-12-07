import { useRouter } from 'expo-router';
import { Switch, Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import Card from '@/views/components/Card';
import Input from '@/views/components/Input';
import ReviewCard from '@/views/components/ReviewCard';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import { ErrorBanner } from '@/views/components/StateViews';
import StatusBadge from '@/views/components/StatusBadge';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useSession } from '@/context/session';
import { DEMO_TECHNICIAN_ID, TECHNICIANS } from '@/models/sampleData/technicians';
import { colors } from '@/views/theme/tokens';
import { useReviewsViewModel } from '@/viewmodels/useReviewsViewModel';

export default function DashboardScreen() {
  const router = useRouter();
  const { name, available, setAvailable, signOut } = useSession();
  const requests = useRequestsStore((s) => s.requests);
  const reviewsVm = useReviewsViewModel(DEMO_TECHNICIAN_ID);

  const me = TECHNICIANS.find((t) => t.id === DEMO_TECHNICIAN_ID);
  const jobs = requests.filter((r) => r.technicianId === DEMO_TECHNICIAN_ID && !r.mine);
  const newRequests = jobs.filter((r) => r.status === 'pending');
  const activeJobs = jobs.filter((r) => ['accepted', 'on_the_way', 'in_progress'].includes(r.status));
  const completedCount = jobs.filter((r) => r.status === 'completed').length;

  const handleLogout = () => {
    signOut();
    router.replace('/login');
  };

  return (
    <Screen>
      <View className="flex-row items-center justify-between">
        <View>
          <Text className="text-sm text-ink-muted">Technician dashboard</Text>
          <Text className="text-2xl font-bold text-ink">{name}</Text>
        </View>
        <AppButton title="Log out" variant="ghost" onPress={handleLogout} />
      </View>

      <Card className="mt-4 flex-row items-center justify-between">
        <View>
          <Text className="text-base font-semibold text-ink">Available for work</Text>
          <Text className="text-xs text-ink-muted">{available ? 'Customers can request you' : 'You are hidden from search'}</Text>
        </View>
        <Switch
          value={available}
          onValueChange={setAvailable}
          trackColor={{ true: colors.primary, false: colors.border }}
        />
      </Card>

      <View className="mt-3 flex-row rounded-3xl bg-brand py-4">
        <View className="flex-1 items-center">
          <Text className="text-xl font-bold text-white">{me?.rating ?? '-'}</Text>
          <Text className="text-xs text-brand-light">Rating</Text>
        </View>
        <View className="w-px bg-white/30" />
        <View className="flex-1 items-center">
          <Text className="text-xl font-bold text-white">{activeJobs.length}</Text>
          <Text className="text-xs text-brand-light">Active</Text>
        </View>
        <View className="w-px bg-white/30" />
        <View className="flex-1 items-center">
          <Text className="text-xl font-bold text-white">{(me?.jobsDone ?? 0) + completedCount}</Text>
          <Text className="text-xs text-brand-light">Jobs done</Text>
        </View>
      </View>

      <SectionTitle title={`New requests (${newRequests.length})`} />
      {newRequests.length === 0 ? <Text className="text-sm text-ink-muted">No new requests right now.</Text> : null}
      {newRequests.map((job) => (
        <Card key={job.id} onPress={() => router.push(`/tech/jobs/${job.id}`)} className="mb-3">
          <Text className="font-bold text-ink">{job.service} · {job.customerName}</Text>
          <Text className="mb-2 text-sm text-ink-muted">{job.date}, {job.time}</Text>
          <Text className="text-sm text-ink-soft" numberOfLines={2}>{job.description}</Text>
        </Card>
      ))}

      <SectionTitle title="Active jobs" />
      {activeJobs.length === 0 ? <Text className="text-sm text-ink-muted">No active jobs.</Text> : null}
      {activeJobs.map((job) => (
        <Card key={job.id} onPress={() => router.push(`/tech/jobs/${job.id}`)} className="mb-3">
          <Text className="font-bold text-ink">{job.service} · {job.customerName}</Text>
          <Text className="mb-2 text-sm text-ink-muted">{job.date}, {job.time}</Text>
          <StatusBadge status={job.status} />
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
