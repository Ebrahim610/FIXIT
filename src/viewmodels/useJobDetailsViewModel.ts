// VIEWMODEL for the Job Details screen (technician): the estimate form, declining a job,
// moving the job to its next step, and the map with directions to the customer (E9).
// The screen only shows what this hook returns.
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';
import { GeoPoint, RequestStatus } from '@/models/entities/ServiceRequest';
import { fetchCustomerPhone } from '@/models/repositories/requestsRepository';
import { phoneCallUrl } from '@/models/rules/contact';
import { directionsUrl } from '@/models/rules/directions';
import { distanceKm, distanceLabel } from '@/models/rules/distance';
import { nextJobStep, waitsForEstimate } from '@/models/rules/jobStatus';
import { isFinished } from '@/models/rules/requestRules';
import { addressToPoint } from '@/models/services/location';
import { FormErrors, hasErrors, validateEstimate } from '@/models/rules/validators';
import { errorFeedback, successFeedback } from '@/models/services/feedback';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useMyLocation } from '@/viewmodels/useMyLocation';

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
  const [foundPoint, setFoundPoint] = useState<GeoPoint | null>(null);
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const here = useMyLocation();

  // A request saved without GPS has only the typed address: find it on the map once.
  const address = job?.address;
  const hasPoint = !!job?.location;
  useEffect(() => {
    if (!address || hasPoint) return;
    let active = true; // the screen may close before the answer arrives
    addressToPoint(address)
      .then((point) => {
        if (active) setFoundPoint(point);
      })
      .catch(() => {}); // not found: the map says "No map location"
    return () => {
      active = false;
    };
  }, [address, hasPoint]);

  const mapPoint = job?.location ?? foundPoint;
  const open = !!job && !isFinished(job);

  // The customer's number, read from Supabase while the job is open (08_customer_phone.sql).
  useEffect(() => {
    if (!open) return;
    let active = true;
    fetchCustomerPhone(id)
      .then((phone) => {
        if (active) setCustomerPhone(phone);
      })
      .catch(() => {}); // offline or no number: the Call button stays hidden
    return () => {
      active = false;
    };
  }, [id, open]);

  const callUrl = open ? phoneCallUrl(customerPhone) : null;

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

  const openDirections = async () => {
    if (!job) return;
    try {
      await Linking.openURL(directionsUrl(mapPoint, job.address));
    } catch {
      setState({ kind: 'error', message: 'Could not open Google Maps on this phone.' });
    }
  };

  const callCustomer = async () => {
    if (!callUrl) return;
    try {
      await Linking.openURL(callUrl);
    } catch {
      setState({ kind: 'error', message: 'Could not open the phone app on this phone.' });
    }
  };

  return {
    job,
    distance: open && here && mapPoint ? distanceLabel(distanceKm(here, mapPoint)) : null,
    canCall: callUrl !== null,
    callCustomer,
    state,
    mapPoint,
    pointFromAddress: !hasPoint && foundPoint !== null,
    canGetDirections: open,
    openDirections,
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
