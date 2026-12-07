import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import Avatar from '@/views/components/Avatar';
import BackButton from '@/views/components/BackButton';
import Card from '@/views/components/Card';
import RatingStars from '@/views/components/RatingStars';
import ReviewCard from '@/views/components/ReviewCard';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import { EmptyState, ErrorBanner } from '@/views/components/StateViews';
import { colors } from '@/views/theme/tokens';
import { useTechnicianProfileViewModel } from '@/viewmodels/useTechnicianProfileViewModel';

export default function TechnicianProfileScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useTechnicianProfileViewModel(id);
  const technician = vm.technician;
  const reviewsVm = vm.reviews;

  if (!technician) {
    return (
      <Screen>
        <BackButton />
        {vm.loading ? (
          <Text className="text-sm text-ink-muted">Loading technician…</Text>
        ) : vm.error ? (
          <>
            <ErrorBanner message={vm.error} />
            <AppButton title="Try again" variant="secondary" onPress={vm.reload} />
          </>
        ) : (
          <EmptyState title="Technician not found" icon="alert-circle-outline" />
        )}
      </Screen>
    );
  }

  return (
    <Screen>
      <BackButton />

      <View className="items-center">
        <Avatar name={technician.name} size={80} />
        <View className="mt-3 flex-row items-center">
          <Text className="text-2xl font-bold text-ink">{technician.name}</Text>
          {technician.verified ? (
            <Ionicons name="shield-checkmark" size={20} color={colors.primary} style={{ marginLeft: 6 }} />
          ) : null}
        </View>
        <Text className="text-sm text-ink-muted">{technician.services.join(' · ')} · {technician.area}</Text>
        <View className="mt-2 flex-row items-center">
          <RatingStars value={technician.rating} size={16} />
          <Text className="ml-2 text-sm text-ink-soft">{technician.rating} ({reviewsVm.reviews.length} reviews)</Text>
        </View>
      </View>

      <View className="mt-5 flex-row">
        <Card className="mr-2 flex-1 items-center">
          <Text className="text-xl font-bold text-brand">{technician.experienceYears}</Text>
          <Text className="text-xs text-ink-muted">Years</Text>
        </Card>
        <Card className="mr-2 flex-1 items-center">
          <Text className="text-xl font-bold text-brand">{technician.jobsDone}</Text>
          <Text className="text-xs text-ink-muted">Jobs done</Text>
        </Card>
        <Card className="flex-1 items-center">
          <Text className="text-xl font-bold text-brand">{technician.priceFrom}</Text>
          <Text className="text-xs text-ink-muted">EGP from</Text>
        </Card>
      </View>

      <SectionTitle title="About" />
      <Text className="text-sm leading-5 text-ink-soft">{technician.about}</Text>

      <SectionTitle title="Services" />
      <View className="flex-row flex-wrap">
        {technician.services.map((service) => (
          <View key={service} className="mb-2 mr-2 rounded-full bg-brand-light px-3 py-1">
            <Text className="text-sm font-medium text-brand-dark">{service}</Text>
          </View>
        ))}
      </View>

      <SectionTitle title={`Reviews (${reviewsVm.reviews.length})`} />
      {reviewsVm.state.kind === 'error' ? <ErrorBanner message={reviewsVm.state.message} /> : null}
      {reviewsVm.state.kind === 'loading' && reviewsVm.reviews.length === 0 ? (
        <Text className="text-sm text-ink-muted">Loading reviews…</Text>
      ) : reviewsVm.reviews.length === 0 ? (
        <Text className="text-sm text-ink-muted">No reviews yet.</Text>
      ) : (
        reviewsVm.reviews.map((review) => (
          <ReviewCard key={review.id} review={review} replyLabel={`Reply from ${technician.name.split(' ')[0]}`} />
        ))
      )}

      <AppButton
        title="Request this technician"
        className="mt-4"
        onPress={() =>
          router.push({
            pathname: '/request/new',
            params: { technicianId: technician.id, service: technician.services[0] },
          })
        }
      />
    </Screen>
  );
}
