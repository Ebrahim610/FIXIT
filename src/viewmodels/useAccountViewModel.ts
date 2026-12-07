// VIEWMODEL for the customer Account tab: who is signed in, and logging out.
import { useState } from 'react';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';

type State = { kind: 'idle' } | { kind: 'loading' };

export function useAccountViewModel() {
  const profile = useSessionStore((s) => s.profile);
  const email = useSessionStore((s) => s.email);
  const signOut = useSessionStore((s) => s.signOut);
  const [state, setState] = useState<State>({ kind: 'idle' });

  // After signing out the route guards send the user back to Login.
  const logOut = async () => {
    setState({ kind: 'loading' });
    await signOut();
    setState({ kind: 'idle' });
  };

  return {
    fullName: profile?.fullName ?? '',
    phone: profile?.phone ?? 'Not added',
    email: email ?? '',
    role: profile?.role === 'technician' ? 'Technician' : 'Customer',
    state,
    logOut,
  };
}
