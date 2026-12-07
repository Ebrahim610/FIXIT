// VIEWMODEL for the technician Dashboard: the signed-in technician, their jobs and their reviews.
// Row Level Security already returns only the jobs assigned to this technician (A3).
import { useEffect, useState } from 'react';
import { ServiceRequest } from '@/models/entities/ServiceRequest';
import { distanceKm, distanceLabel } from '@/models/rules/distance';
import { syncStatusMessage } from '@/models/rules/syncStatus';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';
import { useTechniciansStore } from '@/viewmodels/stores/useTechniciansStore';
import { useMyLocation } from '@/viewmodels/useMyLocation';
import { useReviewsViewModel } from '@/viewmodels/useReviewsViewModel';

const ACTIVE = ['accepted', 'on_the_way', 'in_progress'];

export function useDashboardViewModel() {
  const profile = useSessionStore((s) => s.profile);
  const signOut = useSessionStore((s) => s.signOut);
  const myId = profile?.id;

  const requests = useRequestsStore((s) => s.requests);
  const refreshing = useRequestsStore((s) => s.loading);
  const refresh = useRequestsStore((s) => s.refresh);
  const online = useRequestsStore((s) => s.online);
  const waiting = useRequestsStore((s) => s.waiting);
  const here = useMyLocation();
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

  const jobs = requests.filter((r) => r.technicianId === myId);
  // UC-08: finished jobs, newest first
  const completedJobs = jobs
    .filter((r) => r.status === 'completed')
    .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));

  // "3.2 km away" for jobs saved with a GPS point, once the technician's location is known
  const jobDistance = (job: ServiceRequest) =>
    here && job.location ? distanceLabel(distanceKm(here, job.location)) : null;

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
    jobsDone: completedJobs.length,
    completedJobs,
    earned: completedJobs.reduce((sum, r) => sum + (r.estimate?.price ?? 0), 0),
    newRequests: jobs.filter((r) => r.status === 'pending'),
    activeJobs: jobs.filter((r) => ACTIVE.includes(r.status)),
    refreshing,
    syncMessage: syncStatusMessage(online, waiting),
    online,
    jobDistance,
    refresh: () => {
      refresh();
      loadTechnicians();
    },
    reviews,
    signOut,
  };
}
