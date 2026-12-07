// SHARED VIEWMODEL (Zustand, Lab 04): the list of service requests that every screen reads
// (Home, My Requests, Request Details, Dashboard, Job Details, Review).
// It is local-first (Lab 06 Part 6): a change shows at once, is saved on the phone (SQLite),
// and is sent to Supabase; offline changes wait and are sent when the phone is online again.
// Changes made on the other phone arrive live through Realtime (Lab 06 Part 5).
import { create } from 'zustand';
import { RequestStatus, ServiceRequest } from '@/models/entities/ServiceRequest';
import { currentUserId } from '@/models/repositories/authRepository';
import { fetchRequests, fromRow, listenToRequests } from '@/models/repositories/requestsRepository';
import { canMoveTo } from '@/models/rules/jobStatus';
import { applyEstimateDecision, createRequest, mergeIncoming, NewRequestInput } from '@/models/rules/requestRules';
import { cacheRequests, loadCachedRequests } from '@/models/services/localStore';
import { countWaiting } from '@/models/services/db';
import { saveChange, syncPending, syncWhenOnline } from '@/models/services/sync';

export type { NewRequestInput };

const OFFLINE_MESSAGE = 'You are offline. Changes are saved on this phone and will be sent when you are back online.';
const CONFLICT_MESSAGE = 'This request was changed on another phone after your change, so your change was not saved. Showing the latest version.';

type RequestsState = {
  requests: ServiceRequest[];
  loading: boolean;
  syncError: string | null;
  online: boolean; // from NetInfo
  waiting: number; // changes saved on the phone that Supabase does not have yet
  startSync: () => () => void;
  listen: (userId: string) => () => void;
  refresh: () => Promise<void>;
  addRequest: (input: NewRequestInput, customerName: string) => string;
  cancelRequest: (id: string) => void;
  decideEstimate: (id: string, approve: boolean) => void;
  reportDispute: (id: string, reason?: string, details?: string) => void;
  markReviewed: (id: string) => void;
  closeReport: (id: string, outcome: string) => Promise<boolean>; // admin only (RLS)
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

  // read how many changes still wait in SQLite (after every save and sync)
  const updateWaiting = () => {
    countWaiting()
      .then((waiting) => set({ waiting }))
      .catch(() => {});
  };

  // After a sync: a skipped change means another phone was newer, so read the latest copy.
  const afterSync = (skipped: number) => {
    updateWaiting();
    if (skipped === 0) {
      set({ syncError: null });
      return;
    }
    get()
      .refresh()
      .then(() => set({ syncError: CONFLICT_MESSAGE }));
  };

  // Save one request: on the phone first, then in the cloud.
  // before = the request before the change (null for a new one), so only the changed columns are sent.
  // Answers true when Supabase has it, false when it waits on the phone or was skipped.
  const persist = async (before: ServiceRequest | null, changed: ServiceRequest) => {
    try {
      const skipped = await saveChange(before, changed);
      afterSync(skipped);
      return skipped === 0;
    } catch (err: any) {
      console.warn('Saved offline, will retry:', err?.message);
      set({ syncError: OFFLINE_MESSAGE });
      updateWaiting();
      return false;
    }
  };

  const replace = (changed: ServiceRequest) => {
    const before = get().requests.find((r) => r.id === changed.id) ?? null;
    setRequests(get().requests.map((r) => (r.id === changed.id ? changed : r)));
    return persist(before, changed);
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
    online: true,
    waiting: 0,

    // Called once by the root layout. Returns the cleanup that stops listening to NetInfo.
    startSync: () => {
      get().refresh();
      return syncWhenOnline(afterSync, (online) => set({ online }));
    },

    // Called by the root layout while someone is signed in. Returns the cleanup that removes the channel.
    listen: (userId) =>
      listenToRequests((row) => setRequests(mergeIncoming(get().requests, fromRow(row, userId)))),

    // 1. show the copy saved on the phone at once, 2. send what waits (SQLite), 3. read the cloud copy.
    refresh: async () => {
      set({ loading: true });
      try {
        const cached = await loadCachedRequests();
        if (cached) set({ requests: cached });

        const skipped = await syncPending();
        const fresh = await fetchRequests(await currentUserId());
        set({ requests: fresh, syncError: skipped > 0 ? CONFLICT_MESSAGE : null });
        await cacheRequests(fresh);
      } catch (err: any) {
        console.warn('Could not load requests from Supabase:', err?.message);
        set({ syncError: 'Could not reach the server. Showing the requests saved on this phone.' });
      } finally {
        set({ loading: false });
        updateWaiting();
      }
    },

    addRequest: (input, customerName) => {
      const created = createRequest(input, customerName, new Date().toISOString());
      setRequests([created, ...get().requests]);
      persist(null, created);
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

    closeReport: (id, outcome) => update(id, { disputeOutcome: outcome }),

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
