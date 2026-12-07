// SHARED VIEWMODEL (Zustand, Lab 04): the list of service requests that every screen reads
// (Home, My Requests, Request Details, Dashboard, Job Details, Review).
// It is local-first (Lab 06 Part 6): a change shows at once, is saved on the phone,
// and is sent to Supabase; offline changes wait and are sent when the phone is online again.
import { create } from 'zustand';
import { RequestStatus, ServiceRequest } from '@/models/entities/ServiceRequest';
import { currentUserId } from '@/models/repositories/authRepository';
import { fetchRequests } from '@/models/repositories/requestsRepository';
import { canMoveTo } from '@/models/rules/jobStatus';
import { applyEstimateDecision, createRequest, NewRequestInput } from '@/models/rules/requestRules';
import { cacheRequests, loadCachedRequests } from '@/models/services/localStore';
import { saveChange, syncPending, syncWhenOnline } from '@/models/services/sync';

export type { NewRequestInput };

const OFFLINE_MESSAGE = 'You are offline. Changes are saved on this phone and will be sent when you are back online.';

type RequestsState = {
  requests: ServiceRequest[];
  loading: boolean;
  syncError: string | null;
  startSync: () => () => void;
  refresh: () => Promise<void>;
  addRequest: (input: NewRequestInput, customerName: string) => string;
  cancelRequest: (id: string) => void;
  decideEstimate: (id: string, approve: boolean) => void;
  reportDispute: (id: string, reason?: string, details?: string) => void;
  markReviewed: (id: string) => void;
  // these three answer true when the change reached Supabase, false when it waits on the phone
  sendEstimate: (id: string, price: number, hours: number) => Promise<boolean>;
  rejectRequest: (id: string, reason: string) => Promise<boolean>;
  setStatus: (id: string, status: RequestStatus) => Promise<boolean>;
};

export const useRequestsStore = create<RequestsState>()((set, get) => {
  // show the new list, and keep the phone's copy up to date
  const setRequests = (requests: ServiceRequest[]) => {
    set({ requests });
    if (!get().loading) cacheRequests(requests).catch(() => {});
  };

  // Save one changed request: on the phone first, then in the cloud.
  // Answers true when Supabase has it, false when it waits on the phone.
  const persist = async (changed: ServiceRequest) => {
    try {
      await saveChange(changed);
      set({ syncError: null });
      return true;
    } catch (err: any) {
      console.warn('Saved offline, will retry:', err?.message);
      set({ syncError: OFFLINE_MESSAGE });
      return false;
    }
  };

  const replace = (changed: ServiceRequest) => {
    setRequests(get().requests.map((r) => (r.id === changed.id ? changed : r)));
    return persist(changed);
  };

  // change some fields of one request without touching the others
  const update = (id: string, changes: Partial<ServiceRequest>) => {
    const current = get().requests.find((r) => r.id === id);
    if (!current) return Promise.resolve(false);
    return replace({ ...current, ...changes, updatedAt: new Date().toISOString() });
  };

  return {
    requests: [], // filled from the phone's copy and Supabase after sign in
    loading: true,
    syncError: null,

    // Called once by the root layout. Returns the cleanup that stops listening to NetInfo.
    startSync: () => {
      get().refresh();
      return syncWhenOnline(() => set({ syncError: null }));
    },

    // 1. show the copy saved on the phone at once, 2. send what waits, 3. read the cloud copy.
    refresh: async () => {
      set({ loading: true });
      try {
        const cached = await loadCachedRequests();
        if (cached) set({ requests: cached });

        await syncPending();
        const fresh = await fetchRequests(await currentUserId());
        set({ requests: fresh, syncError: null });
        await cacheRequests(fresh);
      } catch (err: any) {
        console.warn('Could not load requests from Supabase:', err?.message);
        set({ syncError: 'Could not reach the server. Showing the requests saved on this phone.' });
      } finally {
        set({ loading: false });
      }
    },

    addRequest: (input, customerName) => {
      const created = createRequest(input, customerName, new Date().toISOString());
      setRequests([created, ...get().requests]);
      persist(created);
      return created.id;
    },

    cancelRequest: (id) => update(id, { status: 'cancelled' }),

    decideEstimate: (id, approve) => {
      const request = get().requests.find((r) => r.id === id);
      if (!request) return;
      const decided = applyEstimateDecision(request, approve, new Date().toISOString());
      if (decided !== request) replace(decided);
    },

    reportDispute: (id, reason, details) => update(id, { disputed: true, disputeReason: reason, disputeDetails: details }),

    markReviewed: (id) => update(id, { reviewed: true }),

    sendEstimate: (id, price, hours) => update(id, { estimate: { price, hours, decision: 'waiting' }, status: 'accepted' }),

    rejectRequest: (id, reason) => update(id, { status: 'cancelled', rejectedReason: reason }),

    // the job rules decide: a step that is not the next one is refused
    setStatus: (id, status) => {
      const current = get().requests.find((r) => r.id === id);
      if (current && !canMoveTo(current, status)) {
        return Promise.reject(new Error('This step is not allowed yet. A job moves one step at a time.'));
      }
      return update(id, { status });
    },
  };
});
