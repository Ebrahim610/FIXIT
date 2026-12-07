// EXTRA UNIT TEST: the job steps (Job Details) and the estimate form. A step can never be skipped.
import { ServiceRequest } from '../src/models/entities/ServiceRequest';
import { canMoveTo, nextJobStep, waitsForEstimate } from '../src/models/rules/jobStatus';
import { hasErrors, validateEstimate } from '../src/models/rules/validators';

const job: ServiceRequest = {
  id: 'job-1',
  mine: false,
  service: 'Plumbing',
  description: 'Water heater is leaking from the bottom.',
  photos: 0,
  photoUrls: [],
  address: '8 Mostafa El Nahas St, Nasr City',
  location: null,
  date: 'Today',
  time: '6:00 PM',
  status: 'pending',
  technicianId: '1',
  technicianName: 'Mahmoud Hassan',
  customerName: 'Laila Mostafa',
  disputed: false,
  reviewed: false,
  updatedAt: '2026-12-01T10:00:00.000Z',
};

const approved: ServiceRequest = { ...job, status: 'accepted', estimate: { price: 300, hours: 2, decision: 'approved' } };

describe('nextJobStep', () => {
  test('a new job has no next step: the estimate comes first', () => {
    expect(waitsForEstimate(job)).toBe(true);
    expect(nextJobStep(job)).toBeNull();
  });

  test('an accepted job waits until the customer approves the estimate', () => {
    const waiting: ServiceRequest = { ...approved, estimate: { price: 300, hours: 2, decision: 'waiting' } };
    expect(nextJobStep(waiting)).toBeNull();
    expect(nextJobStep(approved)).toBe('on_the_way');
  });

  test('the steps follow each other in order', () => {
    expect(nextJobStep({ ...approved, status: 'on_the_way' })).toBe('in_progress');
    expect(nextJobStep({ ...approved, status: 'in_progress' })).toBe('completed');
  });

  test('a finished job has no next step', () => {
    expect(nextJobStep({ ...approved, status: 'completed' })).toBeNull();
    expect(nextJobStep({ ...job, status: 'cancelled' })).toBeNull();
  });
});

describe('canMoveTo', () => {
  test('only the next step is allowed', () => {
    expect(canMoveTo(approved, 'on_the_way')).toBe(true);
  });

  test('skipping a step is blocked', () => {
    expect(canMoveTo(approved, 'in_progress')).toBe(false);
    expect(canMoveTo(approved, 'completed')).toBe(false);
    expect(canMoveTo(job, 'on_the_way')).toBe(false);
  });

  test('going back is blocked', () => {
    expect(canMoveTo({ ...approved, status: 'in_progress' }, 'on_the_way')).toBe(false);
  });
});

describe('validateEstimate', () => {
  test('a price and hours above 0 are fine', () => {
    expect(hasErrors(validateEstimate('300', '2'))).toBe(false);
  });

  test('empty, zero and text values give a message', () => {
    expect(validateEstimate('', 'two')).toEqual({
      price: 'Price is required.',
      hours: 'Hours must be a number greater than 0.',
    });
    expect(validateEstimate('0', '2').price).toBe('Price must be a number greater than 0.');
  });

  test('one visit cannot be longer than 24 hours', () => {
    expect(validateEstimate('300', '30').hours).toBe('One visit can be at most 24 hours.');
  });
});
