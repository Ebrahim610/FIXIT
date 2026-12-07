// VIEWMODEL for a technician's reviews: the list on the Technician Profile and the Dashboard,
// and the technician's reply on the Dashboard. The list is saved on the phone, so it shows offline.
import { useEffect, useState } from 'react';
import { Review } from '@/models/entities/Review';
import { fetchReviews, replyToReview } from '@/models/repositories/reviewRepository';
import { validateReply } from '@/models/rules/validators';
import { errorFeedback, successFeedback } from '@/models/services/feedback';
import { cacheReviews, loadCachedReviews } from '@/models/services/localStore';

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'success' } | { kind: 'error'; message: string };

export function useReviewsViewModel(technicianId: string | undefined) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [state, setState] = useState<State>({ kind: 'idle' });

  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [replyText, setReplyTextValue] = useState('');
  const [replyError, setReplyError] = useState<string | undefined>();
  const [sendingReply, setSendingReply] = useState(false);

  // 1. show the copy saved on the phone at once, 2. read the cloud copy and save it.
  // Every state change runs inside .then, after the phone answers, never straight inside the effect below.
  const load = () => {
    if (!technicianId) return Promise.resolve();
    return loadCachedReviews(technicianId)
      .catch(() => null)
      .then(async (cached) => {
        if (cached) setReviews(cached);
        setState({ kind: 'loading' });
        try {
          const fresh = await fetchReviews(technicianId);
          setReviews(fresh);
          setState({ kind: 'success' });
          await cacheReviews(technicianId, fresh);
        } catch (err: any) {
          const message = err?.message ?? 'Could not load the reviews.';
          setState({ kind: 'error', message: cached ? `${message} Showing the reviews saved on this phone.` : message });
        }
      });
  };

  useEffect(() => {
    load();
  }, [technicianId]);

  const startReply = (reviewId: string) => {
    setReplyingTo(reviewId);
    setReplyTextValue('');
    setReplyError(undefined);
  };

  const setReplyText = (value: string) => {
    setReplyTextValue(value);
    setReplyError(undefined);
  };

  const sendReply = async () => {
    if (!replyingTo || !technicianId) return;
    const problem = validateReply(replyText);
    if (problem) {
      setReplyError(problem);
      return;
    }

    setSendingReply(true);
    try {
      const updated = await replyToReview(replyingTo, replyText.trim());
      const next = reviews.map((r) => (r.id === updated.id ? updated : r));
      setReviews(next);
      setReplyingTo(null);
      successFeedback();
      cacheReviews(technicianId, next).catch(() => {}); // the cloud has it; the phone copy can wait
    } catch (err: any) {
      setReplyError(err?.message ?? 'Could not send your reply. Please try again.');
      errorFeedback();
    } finally {
      setSendingReply(false);
    }
  };

  return {
    reviews,
    state,
    reload: load,
    replyingTo,
    startReply,
    cancelReply: () => setReplyingTo(null),
    replyText,
    setReplyText,
    replyError,
    sendingReply,
    sendReply,
  };
}
