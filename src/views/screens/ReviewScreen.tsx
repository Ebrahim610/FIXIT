// VIEW: Review. Only shows the form; all state and logic is in useReviewViewModel.
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { Text, View } from 'react-native';
import { REVIEW_TAGS } from '@/models/entities/Review';
import { MAX_REVIEW_LENGTH } from '@/models/rules/validators';
import AppButton from '@/views/components/AppButton';
import BackButton from '@/views/components/BackButton';
import Chip from '@/views/components/Chip';
import Input from '@/views/components/Input';
import RatingStars from '@/views/components/RatingStars';
import Screen from '@/views/components/Screen';
import { EmptyState, ErrorBanner } from '@/views/components/StateViews';
import { colors } from '@/views/theme/tokens';
import { useReviewViewModel } from '@/viewmodels/useReviewViewModel';

export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vm = useReviewViewModel(id);

  if (vm.state.kind === 'success') {
    return (
      <Screen>
        <View className="items-center py-16">
          <Ionicons name="checkmark-circle" size={72} color={colors.primary} />
          <Text className="mt-3 text-2xl font-bold text-ink">Thank you!</Text>
          <Text className="mt-1 text-center text-sm text-ink-muted">Your review helps other customers choose.</Text>
        </View>
        <BackButton label="Back to request" />
      </Screen>
    );
  }

  if (!vm.request || !vm.canReview) {
    return (
      <Screen>
        <BackButton />
        <EmptyState title="Nothing to review" message="You can rate a job once, after it is completed." icon="alert-circle-outline" />
      </Screen>
    );
  }

  const sending = vm.state.kind === 'loading';

  return (
    <Screen title="Rate your technician">
      <BackButton />
      <Text className="mb-3 text-base text-ink-soft">
        How was {vm.request.technicianName} for your {vm.request.service.toLowerCase()} job?
      </Text>

      <View className="items-center py-2">
        <RatingStars value={vm.rating} size={40} onChange={vm.setRating} />
        {vm.errors.rating ? <Text className="mt-1 text-xs text-rose-600">{vm.errors.rating}</Text> : null}
      </View>

      <Text className="mb-2 mt-4 text-sm font-medium text-ink-soft">What went well?</Text>
      <View className="flex-row flex-wrap">
        {REVIEW_TAGS.map((tag) => (
          <Chip key={tag} label={tag} selected={vm.tags.includes(tag)} onPress={() => vm.toggleTag(tag)} />
        ))}
      </View>

      <Input
        label={vm.rating > 0 && vm.rating <= 2 ? 'What went wrong?' : 'Comment (optional)'}
        value={vm.comment}
        onChangeText={vm.setComment}
        placeholder="Tell others about your experience"
        multiline
        maxLength={MAX_REVIEW_LENGTH}
        error={vm.errors.comment}
      />

      {vm.state.kind === 'error' ? <ErrorBanner message={vm.state.message} /> : null}
      <AppButton title={sending ? 'Sending…' : 'Submit review'} onPress={vm.submit} disabled={sending} />
    </Screen>
  );
}
