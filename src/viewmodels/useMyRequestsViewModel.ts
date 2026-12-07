// VIEWMODEL for the My Requests screen: which tab is open and which requests it shows.
import { useState } from 'react';
import { filterByTab } from '@/models/rules/requestRules';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';

export type RequestsTab = 'Active' | 'Completed';

export function useMyRequestsViewModel() {
  const requests = useRequestsStore((s) => s.requests);
  const loading = useRequestsStore((s) => s.loading);
  const syncError = useRequestsStore((s) => s.syncError);
  const refresh = useRequestsStore((s) => s.refresh);
  const [tab, setTab] = useState<RequestsTab>('Active');

  return {
    tab,
    setTab: (value: string) => setTab(value as RequestsTab),
    visible: filterByTab(requests, tab),
    loading,
    error: syncError,
    refresh,
  };
}
