// VIEWMODEL for the Job Details screen (technician): the estimate form, declining a job,
// and moving the job to its next step. The screen only shows what this hook returns.
import { useState } from 'react';
import { RequestStatus } from '@/models/entities/ServiceRequest';
import { nextJobStep, waitsForEstimate } from '@/models/rules/jobStatus';
import { FormErrors, hasErrors, validateEstimate } from '@/models/rules/validators';
import { errorFeedback, successFeedback } from '@/models/services/feedback';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';

export const REJECT_REASONS = ['Fully booked', 'Outside my area', 'Not my service', 'Need more details'];

// the button text for each next step
const NEXT_LABELS: Partial<Record<RequestStatus, string>> = {
  on_the_way: 'I am on the way',
  in_progress: 'Start the job',
  completed: 'Mark as completed',
};

const SAVED_OFFLINE = 'Saved on this phone. It will be sent when you are back online.';

type State =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; message: string }
  | { kind: 'error'; message: string };

export function useJobDetailsViewModel(id: string) {
  const job = useRequestsStore((s) => s.requests.find((r) => r.id === id));
  const sendEstimate = useRequestsStore((s) => s.sendEstimate);
  const rejectRequest = useRequestsStore((s) => s.rejectRequest);
  const setStatus = useRequestsStore((s) => s.setStatus);

  const [price, setPriceValue] = useState('');
  const [hours, setHoursValue] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [declining, setDeclining] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [state, setState] = useState<State>({ kind: 'idle' });

  const nextStatus = job ? nextJobStep(job) : null;

  const setPrice = (value: string) => {
    setPriceValue(value);
    setErrors((current) => ({ ...current, price: undefined }));
  };

  const setHours = (value: string) => {
    setHoursValue(value);
    setErrors((current) => ({ ...current, hours: undefined }));
  };

  // Runs one change and turns the answer into the screen state. Answers true when it was saved.
  const run = async (change: () => Promise<boolean>, doneMessage: string) => {
    setState({ kind: 'loading' });
    try {
      const sent = await change();
      setState({ kind: 'success', message: sent ? doneMessage : SAVED_OFFLINE });
      successFeedback();
      return true;
    } catch (err: any) {
      setState({ kind: 'error', message: err?.message ?? 'Could not save this change. Please try again.' });
      errorFeedback();
      return false;
    }
  };

  const submitEstimate = async () => {
    if (!job || !waitsForEstimate(job)) return;
    const newErrors = validateEstimate(price, hours);
    setErrors(newErrors);
    if (hasErrors(newErrors)) return;
    await run(() => sendEstimate(job.id, Number(price), Number(hours)), 'Estimate sent. The customer can approve it now.');
  };

  // Answers true when the job was declined, so the screen can go back to the dashboard.
  const decline = async () => {
    if (!job || !waitsForEstimate(job)) return false;
    if (!rejectReason) {
      setState({ kind: 'error', message: 'Choose why you are declining.' });
      return false;
    }
    return run(() => rejectRequest(job.id, rejectReason), 'Request declined.');
  };

  const goToNextStep = async () => {
    if (!job || !nextStatus) return;
    await run(() => setStatus(job.id, nextStatus), 'Job updated. The customer can see the new status.');
  };

  return {
    job,
    state,
    price,
    setPrice,
    hours,
    setHours,
    errors,
    submitEstimate,
    canSendEstimate: job ? waitsForEstimate(job) : false,
    declining,
    startDeclining: () => setDeclining(true),
    rejectReason,
    setRejectReason,
    decline,
    nextLabel: nextStatus ? NEXT_LABELS[nextStatus] : null,
    goToNextStep,
  };
}
