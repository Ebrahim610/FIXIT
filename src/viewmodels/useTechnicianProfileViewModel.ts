// VIEWMODEL for the Technician Profile screen: one technician and their reviews.
import { useEffect } from 'react';
import { useReviewsViewModel } from '@/viewmodels/useReviewsViewModel';
import { useTechniciansStore } from '@/viewmodels/stores/useTechniciansStore';

export function useTechnicianProfileViewModel(id: string | undefined) {
  const technician = useTechniciansStore((s) => s.technicians.find((t) => t.id === id));
  const state = useTechniciansStore((s) => s.state);
  const loadOnce = useTechniciansStore((s) => s.loadOnce);
  const reload = useTechniciansStore((s) => s.load);
  const reviews = useReviewsViewModel(technician?.id);

  useEffect(() => {
    loadOnce();
  }, [loadOnce]);

  return {
    technician,
    reviews,
    loading: !technician && (state.kind === 'loading' || state.kind === 'idle'),
    error: !technician && state.kind === 'error' ? state.message : null,
    reload,
  };
}
