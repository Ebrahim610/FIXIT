// VIEWMODEL for the My Requests screen: which tab is open and which requests it shows.
import { useState } from 'react';
import { useRequests } from '@/context/requests';
import { filterByTab } from '@/lib/requestRules';

export type RequestsTab = 'Active' | 'Completed';

export function useMyRequestsViewModel() {
  const { requests, loading, syncError, refresh } = useRequests();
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
