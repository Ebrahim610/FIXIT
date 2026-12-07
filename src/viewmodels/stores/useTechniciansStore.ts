// SHARED VIEWMODEL (Zustand, Lab 04): the technician list that Home, Technician List,
// Technician Profile and New Request all read. Loaded once, reloaded on pull or retry.
import { create } from 'zustand';
import { GeoPoint } from '@/models/entities/ServiceRequest';
import { Technician } from '@/models/entities/Technician';
import { withDistances } from '@/models/rules/distance';
import { getCurrentLocation, LOCATION_DENIED } from '@/models/services/location';
import {
  fetchTechnicians,
  saveAvailability,
  saveTechnicianProfile,
  TechnicianProfileChanges,
} from '@/models/repositories/technicianRepository';

type LoadState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success' }
  | { kind: 'error'; message: string };

type TechniciansState = {
  technicians: Technician[];
  state: LoadState;
  offlineNotice: string | null; // shown when the list comes from the phone's saved copy
  myLocation: GeoPoint | null; // the customer's GPS position, to sort technicians by distance
  locationNotice: string | null; // why distances are missing (permission refused, no GPS)
  locationAsked: boolean;
  load: () => Promise<void>;
  loadOnce: () => void;
  locateOnce: () => Promise<void>;
  setAvailability: (technicianId: string, available: boolean) => Promise<boolean>;
  saveProfile: (technicianId: string, changes: TechnicianProfileChanges) => Promise<void>;
};

export const useTechniciansStore = create<TechniciansState>()((set, get) => ({
  technicians: [],
  state: { kind: 'idle' },
  offlineNotice: null,
  myLocation: null,
  locationNotice: null,
  locationAsked: false,

  load: async () => {
    set({ state: { kind: 'loading' } });
    try {
      const { technicians, fromCache } = await fetchTechnicians();
      set({
        technicians: withDistances(technicians, get().myLocation),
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

  // Ask for the phone's location once per app run, then add a distance to every technician.
  locateOnce: async () => {
    if (get().locationAsked) return;
    set({ locationAsked: true });
    try {
      const myLocation = await getCurrentLocation();
      set({ myLocation, locationNotice: null, technicians: withDistances(get().technicians, myLocation) });
    } catch (err: any) {
      set({
        locationNotice:
          err?.message === LOCATION_DENIED
            ? 'Allow location access to see the nearest technicians first.'
            : 'Could not find your location. Technicians are sorted by rating.',
      });
    }
  },

  // Show the change at once; put it back if Supabase refuses it. Answers true when it was saved.
  setAvailability: async (technicianId, available) => {
    const change = (value: boolean) =>
      set({ technicians: get().technicians.map((t) => (t.id === technicianId ? { ...t, available: value } : t)) });
    change(available);
    try {
      await saveAvailability(technicianId, available);
      return true;
    } catch (err: any) {
      console.warn('Could not save availability:', err?.message);
      change(!available);
      return false;
    }
  },

  // Edit profile: saved in Supabase first (it needs the internet), then shown in every screen.
  // Throws when it could not be saved, so the form can show the error.
  saveProfile: async (technicianId, changes) => {
    await saveTechnicianProfile(technicianId, changes);
    set({ technicians: get().technicians.map((t) => (t.id === technicianId ? { ...t, ...changes } : t)) });
  },
}));
