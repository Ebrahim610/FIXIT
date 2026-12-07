// MODEL (data source): sends the changes that wait on the phone to Supabase (Lab 06 Part 6).
// A change is saved on the phone first, so nothing is lost when the phone is offline.
import NetInfo from '@react-native-community/netinfo';
import { ServiceRequest } from '@/models/entities/ServiceRequest';
import { saveRequests } from '@/models/repositories/requestsRepository';
import { addPending, loadPending, removePending } from '@/models/services/localStore';

// Send every change that waits on the phone. On an error they stay in the queue for the next try.
export async function syncPending() {
  const pending = await loadPending();
  if (pending.length === 0) return;
  await saveRequests(pending);
  await removePending(pending.map((r) => r.id));
}

// Keep one changed request on the phone, then try to send it.
export async function saveChange(request: ServiceRequest) {
  await addPending(request);
  await syncPending();
}

// When the connection comes back, send what waits. Returns the function that stops listening.
export function syncWhenOnline(onSynced: () => void) {
  return NetInfo.addEventListener((state) => {
    if (state.isConnected) {
      syncPending()
        .then(onSynced)
        .catch(() => {}); // still failing: the changes stay in the queue
    }
  });
}
