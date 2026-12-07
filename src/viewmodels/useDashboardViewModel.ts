// VIEWMODEL for the technician Dashboard: the signed-in technician, their jobs and their reviews.
import { useEffect, useState } from 'react';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';
import { useTechniciansStore } from '@/viewmodels/stores/useTechniciansStore';
import { useReviewsViewModel } from '@/viewmodels/useReviewsViewModel';

const ACTIVE = ['accepted', 'on_the_way', 'in_progress'];

export function useDashboardViewModel() {
  const profile = useSessionStore((s) => s.profile);
  const signOut = useSessionStore((s) => s.signOut);
  const myId = profile?.id;

  const requests = useRequestsStore((s) => s.requests);
  const refreshing = useRequestsStore((s) => s.loading);
  const refresh = useRequestsStore((s) => s.refresh);
  const me = useTechniciansStore((s) => s.technicians.find((t) => t.id === myId));
  const loadTechnicians = useTechniciansStore((s) => s.load);
  const setAvailability = useTechniciansStore((s) => s.setAvailability);
  const reviews = useReviewsViewModel(myId);
  const [availabilityError, setAvailabilityError] = useState<string | null>(null);

  // read the newest jobs and this technician's own row when the dashboard opens
  useEffect(() => {
    refresh();
    loadTechnicians();
  }, [refresh, loadTechnicians]);

  const jobs = requests.filter((r) => r.technicianId === myId && !r.mine);

  const toggleAvailable = async (value: boolean) => {
    if (!myId) return;
    setAvailabilityError(null);
    const saved = await setAvailability(myId, value);
    if (!saved) setAvailabilityError('Could not change your availability. Check your internet and try again.');
  };

  return {
    name: profile?.fullName ?? '',
    available: me?.available ?? false,
    toggleAvailable,
    availabilityError,
    rating: me ? me.rating.toFixed(1) : '-',
    jobsDone: (me?.jobsDone ?? 0) + jobs.filter((r) => r.status === 'completed').length,
    newRequests: jobs.filter((r) => r.status === 'pending'),
    activeJobs: jobs.filter((r) => ACTIVE.includes(r.status)),
    refreshing,
    refresh: () => {
      refresh();
      loadTechnicians();
    },
    reviews,
    signOut,
  };
}
