// VIEWMODEL for the Review screen: the customer rates the technician of a completed job.
// The screen only shows what this hook returns and calls its functions.
import { useState } from 'react';
import { addReview } from '@/models/repositories/reviewRepository';
import { FormErrors, hasErrors, validateReview } from '@/models/rules/validators';
import { errorFeedback, successFeedback, tapFeedback } from '@/models/services/feedback';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'success' } | { kind: 'error'; message: string };

export function useReviewViewModel(requestId: string) {
  const request = useRequestsStore((s) => s.requests.find((r) => r.id === requestId));
  const markReviewed = useRequestsStore((s) => s.markReviewed);

  const [rating, setRatingValue] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setCommentValue] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [state, setState] = useState<State>({ kind: 'idle' });

  const setRating = (value: number) => {
    setRatingValue(value);
    setErrors((current) => ({ ...current, rating: undefined, comment: undefined }));
    tapFeedback();
  };

  const setComment = (value: string) => {
    setCommentValue(value);
    setErrors((current) => ({ ...current, comment: undefined }));
  };

  const toggleTag = (tag: string) => {
    setTags((current) => (current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag]));
  };

  const submit = async () => {
    if (!request || !request.technicianId) return;
    const newErrors = validateReview(rating, comment);
    setErrors(newErrors);
    if (hasErrors(newErrors)) {
      errorFeedback();
      return;
    }

    setState({ kind: 'loading' });
    try {
      await addReview({
        requestId: request.id,
        technicianId: request.technicianId,
        rating,
        tags,
        comment: comment.trim() || null,
      });
      markReviewed(request.id);
      setState({ kind: 'success' });
      successFeedback();
    } catch (err: any) {
      setState({ kind: 'error', message: err?.message ?? 'Could not send your review. Please try again.' });
      errorFeedback();
    }
  };

  return {
    request,
    // a review is possible once, for a completed job with a technician
    canReview: !!request && request.status === 'completed' && !!request.technicianId && !request.reviewed,
    rating,
    setRating,
    tags,
    toggleTag,
    comment,
    setComment,
    errors,
    state,
    submit,
  };
}
