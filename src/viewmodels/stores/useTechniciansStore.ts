// SHARED VIEWMODEL (Zustand, Lab 04): the technician list that Home, Technician List,
// Technician Profile and New Request all read. Loaded once, reloaded on pull or retry.
import { create } from 'zustand';
import { Technician } from '@/models/entities/Technician';
import { fetchTechnicians } from '@/models/repositories/technicianRepository';

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success' }
  | { kind: 'error'; message: string };

type TechniciansState = {
  technicians: Technician[];
  state: LoadState;
  offlineNotice: string | null; // shown when the list comes from the phone's saved copy
  load: () => Promise<void>;
  loadOnce: () => void;
};

export const useTechniciansStore = create<TechniciansState>()((set, get) => ({
  technicians: [],
  state: { kind: 'idle' },
  offlineNotice: null,

  load: async () => {
    set({ state: { kind: 'loading' } });
    try {
      const { technicians, fromCache } = await fetchTechnicians();
      set({
        technicians,
        state: { kind: 'success' },
        offlineNotice: fromCache ? 'You are offline. Showing the technicians saved on this phone.' : null,
      });
    } catch (err: any) {
      console.warn('Could not load technicians:', err?.message);
      set({ state: { kind: 'error', message: 'Could not load technicians. Check your internet and try again.' } });
    }
  },

  // Screens call this when they open: it loads only if nothing was loaded yet.
  loadOnce: () => {
    const { state, technicians } = get();
    if (state.kind === 'idle' || (state.kind === 'error' && technicians.length === 0)) get().load();
  },
}));
