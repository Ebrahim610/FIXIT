import { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { Review } from '@/models/entities/Review';
import Card from '@/views/components/Card';
import RatingStars from '@/views/components/RatingStars';

type ReviewCardProps = {
  review: Review;
  replyLabel: string; // e.g. "Your reply" or "Reply from Mahmoud"
  children?: ReactNode; // extra controls under the review (the Dashboard's reply form)
};

export default function ReviewCard({ review, replyLabel, children }: ReviewCardProps) {
  return (
    <Card className="mb-3">
      <View className="flex-row items-center justify-between">
        <Text className="font-semibold text-ink">{review.customerName}</Text>
        <RatingStars value={review.rating} size={13} />
      </View>
      {review.tags.length > 0 ? <Text className="mt-1 text-xs font-medium text-brand">{review.tags.join(' · ')}</Text> : null}
      {review.comment ? <Text className="mt-1 text-sm text-ink-soft">{review.comment}</Text> : null}
      {review.reply ? (
        <View className="mt-2 rounded-lg bg-sand p-2">
          <Text className="text-xs font-semibold text-ink-soft">{replyLabel}</Text>
          <Text className="text-sm text-ink-soft">{review.reply}</Text>
        </View>
      ) : null}
      {children}
    </Card>
  );
}
