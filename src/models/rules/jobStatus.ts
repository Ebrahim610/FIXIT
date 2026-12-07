// MODEL rules for a technician's job: the order of its steps, and which step may come next.
// Plain functions: no React, no storage, so the store, the ViewModel and the unit tests can use them.
import { RequestStatus, ServiceRequest } from '@/models/entities/ServiceRequest';

// The order of a job:
// pending → (estimate sent) accepted → (customer approves) on_the_way → in_progress → completed.
// 'cancelled' is not a step: the technician declines, or the customer cancels or declines the estimate.
export function nextJobStep(job: ServiceRequest): RequestStatus | null {
  switch (job.status) {
    case 'accepted':
      return job.estimate?.decision === 'approved' ? 'on_the_way' : null; // waits for the customer
    case 'on_the_way':
      return 'in_progress';
    case 'in_progress':
      return 'completed';
    default:
      return null; // pending: the estimate comes first. completed and cancelled: the job is finished.
  }
}

// A status change is allowed only when it is exactly the next step, so no step can be skipped.
export function canMoveTo(job: ServiceRequest, status: RequestStatus) {
  return nextJobStep(job) === status;
}

// A new job: the technician sends an estimate or declines it.
export function waitsForEstimate(job: ServiceRequest) {
  return job.status === 'pending';
}
