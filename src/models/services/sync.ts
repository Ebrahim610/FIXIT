// MODEL (data source): sends the changes that wait on the phone to Supabase (Lab 06 Part 6).
// A change is saved in SQLite first (synced = 0), so nothing is lost when the phone is offline.
import NetInfo from '@react-native-community/netinfo';
import { ServiceRequest } from '@/models/entities/ServiceRequest';
import { changedColumns, insertRequest, toRow, updateRequest } from '@/models/repositories/requestsRepository';
import { loadWaiting, markSynced, queueChange } from '@/models/services/db';

// Send every change that waits. On an error it throws, and the rest stay waiting for the next try.
// Answers how many changes were skipped because Supabase already had a newer change.
async function sendWaiting() {
  const waiting = await loadWaiting();
  let skipped = 0;
  for (const change of waiting) {
    if (change.isNew) {
      await insertRequest(change.fields);
    } else if (!(await updateRequest(change.id, change.fields, change.updatedAt))) {
      skipped += 1;
    }
    await markSynced(change.id, change.updatedAt);
  }
  return skipped;
}

// One sync at a time: a second call waits for the first, then reads the queue again.
// (Two at once could send the same change twice.)
let lastSync: Promise<unknown> = Promise.resolve();

export function syncPending(): Promise<number> {
  const run = lastSync.catch(() => {}).then(sendWaiting);
  lastSync = run;
  return run;
}

// Keep one change on the phone, then try to send it.
// before = the request as it was (null for a new request): only the changed columns are sent.
export async function saveChange(before: ServiceRequest | null, after: ServiceRequest) {
  await queueChange({
    id: after.id,
    isNew: before === null,
    fields: before ? changedColumns(before, after) : toRow(after),
    updatedAt: after.updatedAt,
  });
  return syncPending();
}

// When the connection comes back, send what waits. Returns the function that stops listening.
// onConnection is told every time the phone goes online or offline.
export function syncWhenOnline(onSynced: (skipped: number) => void, onConnection: (online: boolean) => void) {
  return NetInfo.addEventListener((state) => {
    onConnection(state.isConnected !== false); // null = not known yet, so do not say offline
    if (state.isConnected) {
      syncPending()
        .then(onSynced)
        .catch(() => {}); // still failing: the changes stay in the queue
    }
  });
}
