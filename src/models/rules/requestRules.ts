// MODEL rules for a service request. Plain functions: no React, no storage,
// so the ViewModels can use them and the unit tests can call them directly.
import { GeoPoint, ServiceRequest } from '@/models/entities/ServiceRequest';

export type NewRequestInput = {
  id: string;
  service: string;
  description: string;
  photoUrls: string[];
  address: string;
  location: GeoPoint | null;
  date: string;
  time: string;
  technicianId: string | null;
  technicianName: string | null;
};

// Builds a new request: every new request starts as 'pending'.
export function createRequest(input: NewRequestInput, customerName: string, now: string): ServiceRequest {
  return {
    ...input,
    description: input.description.trim(),
    address: input.address.trim(),
    photos: input.photoUrls.length,
    mine: true,
    status: 'pending',
    customerName,
    disputed: false,
    reviewed: false,
    updatedAt: now,
  };
}

// Approving keeps the job going. Declining cancels the request.
// A request with no estimate, or one already decided, does not change.
export function applyEstimateDecision(request: ServiceRequest, approve: boolean, now: string): ServiceRequest {
  if (!request.estimate || request.estimate.decision !== 'waiting') return request;
  return {
    ...request,
    estimate: { ...request.estimate, decision: approve ? 'approved' : 'declined' },
    status: approve ? request.status : 'cancelled',
    updatedAt: now,
  };
}

// A request that arrived from Realtime: add it to the list, or replace our copy,
// unless our copy is newer (a change made on this phone that is not sent yet).
export function mergeIncoming(requests: ServiceRequest[], incoming: ServiceRequest): ServiceRequest[] {
  const current = requests.find((r) => r.id === incoming.id);
  if (!current) return [incoming, ...requests];
  if (Date.parse(current.updatedAt) > Date.parse(incoming.updatedAt)) return requests;
  return requests.map((r) => (r.id === incoming.id ? incoming : r));
}

// Admin (UC-19): a report is open until the admin writes an outcome.
export function isReportOpen(request: ServiceRequest) {
  return request.disputed && !request.disputeOutcome;
}

// The reported requests for the admin: open ones first, then the newest.
export function reportedRequests(requests: ServiceRequest[]) {
  return requests
    .filter((r) => r.disputed)
    .sort((a, b) => Number(isReportOpen(b)) - Number(isReportOpen(a)) || Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
}

export function isFinished(request: ServiceRequest) {
  return request.status === 'completed' || request.status === 'cancelled';
}

// A customer can cancel only before the technician is on the way.
export function canCancel(request: ServiceRequest) {
  return request.status === 'pending' || request.status === 'accepted';
}

// My Requests tabs: Active = not finished yet, Completed = completed or cancelled.
export function filterByTab(requests: ServiceRequest[], tab: 'Active' | 'Completed') {
  return requests.filter((r) => r.mine && (tab === 'Active' ? !isFinished(r) : isFinished(r)));
}
