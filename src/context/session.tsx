// TEMPORARY bridge: older screens still call useSession(). It now reads the real
// signed-in user from useSessionStore (Zustand + Supabase). New code should use
// useSessionStore directly; delete this file once no screen imports it.
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';

export type { Role } from '@/models/entities/Profile';

export function useSession() {
  const profile = useSessionStore((s) => s.profile);
  const available = useSessionStore((s) => s.available);
  const setAvailable = useSessionStore((s) => s.setAvailable);
  const signOut = useSessionStore((s) => s.signOut);

  return {
    name: profile?.fullName ?? '',
    role: profile?.role ?? 'customer',
    userId: profile?.id ?? null,
    available,
    setAvailable,
    signOut,
  };
}
