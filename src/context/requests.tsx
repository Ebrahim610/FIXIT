// SHARED VIEWMODEL: the list of service requests that every screen reads
// (Home, My Requests, Request Details, Dashboard, Job Details, Review).
// It is local-first (Lab 06 Part 6): a change shows at once, is saved on the phone,
// and is sent to Supabase; offline changes wait and are sent when the phone is online again.
import NetInfo from '@react-native-community/netinfo';
import { createContext, ReactNode, useContext, useEffect, useState } from 'react';
import { INITIAL_REQUESTS, RequestStatus, ServiceRequest } from '@/data/requests';
import { applyEstimateDecision, createRequest, NewRequestInput } from '@/lib/requestRules';
import { addPending, cacheRequests, loadCachedRequests, loadPending, removePending } from '@/services/localStore';
import { fetchRequests, saveRequests } from '@/services/requestsRepository';

export type { NewRequestInput };

const OFFLINE_MESSAGE = 'You are offline. Changes are saved on this phone and will be sent when you are back online.';

type RequestsValue = {
  requests: ServiceRequest[];
  loading: boolean;
  syncError: string | null;
  refresh: () => Promise<void>;
  getRequest: (id: string) => ServiceRequest | undefined;
  addRequest: (input: NewRequestInput, customerName: string) => string;
  cancelRequest: (id: string) => void;
  decideEstimate: (id: string, approve: boolean) => void;
  reportDispute: (id: string, reason?: string, details?: string) => void;
  markReviewed: (id: string) => void;
  sendEstimate: (id: string, price: number, hours: number) => void;
  rejectRequest: (id: string, reason: string) => void;
  setStatus: (id: string, status: RequestStatus) => void;
};

const RequestsContext = createContext<RequestsValue | null>(null);

// Send every change that waits on the phone. On an error they stay in the queue for the next try.
async function syncPending() {
  const pending = await loadPending();
  if (pending.length === 0) return;
  await saveRequests(pending);
  await removePending(pending.map((r) => r.id));
}

export function RequestsProvider({ children }: { children: ReactNode }) {
  const [requests, setRequests] = useState<ServiceRequest[]>(INITIAL_REQUESTS);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  // 1. show the copy saved on the phone at once, 2. send what waits, 3. read the cloud copy.
  const refresh = async () => {
    setLoading(true);
    try {
      const cached = await loadCachedRequests();
      if (cached) setRequests(cached);

      await syncPending();
      const fresh = await fetchRequests();
      setRequests(fresh);
      await cacheRequests(fresh);
      setSyncError(null);
    } catch (err: any) {
      console.warn('Could not load requests from Supabase:', err?.message);
      setSyncError('Could not reach the server. Showing the requests saved on this phone.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refresh();
    // when the connection comes back, send what waits (Lab 06 Part 6)
    const unsubscribe = NetInfo.addEventListener((state) => {
      if (state.isConnected) {
        syncPending()
          .then(() => setSyncError(null))
          .catch(() => {});
      }
    });
    return unsubscribe;
  }, []);

  // keep the phone's copy up to date after every change
  useEffect(() => {
    if (!loading) cacheRequests(requests).catch(() => {});
  }, [requests, loading]);

  // Save one changed request: on the phone first, then in the cloud.
  const persist = async (changed: ServiceRequest) => {
    try {
      await addPending(changed);
      await syncPending();
      setSyncError(null);
    } catch (err: any) {
      console.warn('Saved offline, will retry:', err?.message);
      setSyncError(OFFLINE_MESSAGE);
    }
  };

  const replace = (changed: ServiceRequest) => {
    setRequests((current) => current.map((r) => (r.id === changed.id ? changed : r)));
    persist(changed);
  };

  // change some fields of one request without touching the others
  const update = (id: string, changes: Partial<ServiceRequest>) => {
    const current = requests.find((r) => r.id === id);
    if (!current) return;
    replace({ ...current, ...changes, updatedAt: new Date().toISOString() });
  };

  const getRequest = (id: string) => requests.find((r) => r.id === id);

  const addRequest = (input: NewRequestInput, customerName: string) => {
    const created = createRequest(input, customerName, new Date().toISOString());
    setRequests((current) => [created, ...current]);
    persist(created);
    return created.id;
  };

  const cancelRequest = (id: string) => update(id, { status: 'cancelled' });

  const decideEstimate = (id: string, approve: boolean) => {
    const request = getRequest(id);
    if (!request) return;
    const decided = applyEstimateDecision(request, approve, new Date().toISOString());
    if (decided !== request) replace(decided);
  };

  const reportDispute = (id: string, reason?: string, details?: string) =>
    update(id, { disputed: true, disputeReason: reason, disputeDetails: details });
  const markReviewed = (id: string) => update(id, { reviewed: true });

  const sendEstimate = (id: string, price: number, hours: number) => {
    update(id, { estimate: { price, hours, decision: 'waiting' }, status: 'accepted' });
  };

  const rejectRequest = (id: string, reason: string) => {
    update(id, { status: 'cancelled', rejectedReason: reason });
  };

  const setStatus = (id: string, status: RequestStatus) => update(id, { status });

  return (
    <RequestsContext.Provider
      value={{ requests, loading, syncError, refresh, getRequest, addRequest, cancelRequest, decideEstimate, reportDispute, markReviewed, sendEstimate, rejectRequest, setStatus }}>
      {children}
    </RequestsContext.Provider>
  );
}

export function useRequests() {
  const ctx = useContext(RequestsContext);
  if (!ctx) throw new Error('useRequests must be used inside RequestsProvider');
  return ctx;
}
