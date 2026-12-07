// VIEWMODEL for the Home screen: greeting, the active request and available technicians.
import { useEffect, useState } from 'react';
import { searchTechnicians } from '@/models/rules/technicianSearch';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';
import { useTechniciansStore } from '@/viewmodels/stores/useTechniciansStore';

export function useHomeViewModel() {
  const fullName = useSessionStore((s) => s.profile?.fullName ?? '');
  const requests = useRequestsStore((s) => s.requests);
  const technicians = useTechniciansStore((s) => s.technicians);
  const state = useTechniciansStore((s) => s.state);
  const offlineNotice = useTechniciansStore((s) => s.offlineNotice);
  const loadOnce = useTechniciansStore((s) => s.loadOnce);
  const locateOnce = useTechniciansStore((s) => s.locateOnce);
  const reload = useTechniciansStore((s) => s.load);
  const [search, setSearch] = useState('');

  useEffect(() => {
    loadOnce();
    locateOnce();
  }, [loadOnce, locateOnce]);

  const activeRequest = requests.find(
    (r) => r.mine && r.status !== 'completed' && r.status !== 'cancelled'
  );

  return {
    firstName: fullName.split(' ')[0],
    search,
    setSearch,
    activeRequest,
    // the nearest available technicians first (best rated when the location is unknown)
    availableTechnicians: searchTechnicians(technicians, { search: '', category: '', onlyAvailable: true, topRated: false }).slice(0, 3),
    loading: state.kind === 'loading' && technicians.length === 0,
    error: state.kind === 'error' ? state.message : null,
    offlineNotice,
    reload,
  };
}
