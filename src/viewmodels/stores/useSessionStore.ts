// SHARED VIEWMODEL (Zustand, Lab 04): who is signed in, for every screen.
// The root layout calls start() once; Supabase then tells us about every sign in and sign out.
import { create } from 'zustand';
import { Profile } from '@/models/entities/Profile';
import { fetchProfile, onAuthChange, signOut as signOutUser } from '@/models/repositories/authRepository';
import { clearQueue } from '@/models/services/db';
import { clearUserData } from '@/models/services/localStore';
import { syncPending } from '@/models/services/sync';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';

type SessionState = {
  status: 'loading' | 'signedOut' | 'signedIn';
  profile: Profile | null;
  email: string | null;
  available: boolean; // technician availability switch (saved to Supabase in task E6)
  start: () => () => void;
  signOut: () => Promise<void>;
  setAvailable: (value: boolean) => void;
};

export const useSessionStore = create<SessionState>()((set) => ({
  status: 'loading',
  profile: null,
  email: null,
  available: true,

  start: () =>
    onAuthChange(async (userId, email) => {
      if (!userId) {
        set({ status: 'signedOut', profile: null, email: null });
        return;
      }
      try {
        const profile = await fetchProfile(userId);
        set({ status: 'signedIn', profile, email });
        // Load this user's requests now: they could not be read before signing in.
        useRequestsStore.getState().refresh();
      } catch (err: any) {
        console.warn('Could not load the profile:', err?.message);
        set({ status: 'signedOut', profile: null, email: null });
      }
    }),

  // Log out: send any waiting offline changes, then remove this user's data from the phone,
  // so the next person who signs in on it sees none of it.
  signOut: async () => {
    try {
      await syncPending();
    } catch (err: any) {
      console.warn('Could not send waiting changes before log out:', err?.message);
    }
    try {
      await clearUserData();
      await clearQueue();
      await signOutUser();
    } catch (err: any) {
      console.warn('Sign out failed:', err?.message);
    }
    useRequestsStore.setState({ requests: [] });
    set({ status: 'signedOut', profile: null, email: null });
  },

  setAvailable: (value) => set({ available: value }),
}));
