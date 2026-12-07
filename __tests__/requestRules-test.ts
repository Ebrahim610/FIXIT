// UNIT TEST 2: the request rules the ViewModels use (approve / decline an estimate, tabs, new requests).
import { ServiceRequest } from '../src/models/entities/ServiceRequest';
import { INITIAL_REQUESTS } from '../test-data/requests';
import { applyEstimateDecision, canCancel, createRequest, filterByTab, mergeIncoming } from '../src/models/rules/requestRules';

const NOW = '2026-12-01T10:00:00.000Z';

const waiting: ServiceRequest = {
  ...INITIAL_REQUESTS[0],
  status: 'accepted',
  estimate: { price: 350, hours: 2, decision: 'waiting' },
};

describe('applyEstimateDecision', () => {
  test('approving keeps the job going', () => {
    const result = applyEstimateDecision(waiting, true, NOW);
    expect(result.estimate?.decision).toBe('approved');
    expect(result.status).toBe('accepted');
    expect(result.updatedAt).toBe(NOW);
  });

  test('declining cancels the request', () => {
    const result = applyEstimateDecision(waiting, false, NOW);
    expect(result.estimate?.decision).toBe('declined');
    expect(result.status).toBe('cancelled');
  });

  test('an estimate that was already decided does not change', () => {
    const approved = applyEstimateDecision(waiting, true, NOW);
    expect(applyEstimateDecision(approved, false, NOW)).toBe(approved);
  });

  test('the original request is not changed (immutable state)', () => {
    applyEstimateDecision(waiting, false, NOW);
    expect(waiting.status).toBe('accepted');
    expect(waiting.estimate?.decision).toBe('waiting');
  });
});

describe('createRequest', () => {
  test('a new request is pending, mine, trimmed and counts its photos', () => {
    const created = createRequest(
      {
        id: 'abc',
        service: 'Plumbing',
        description: '  Sink is leaking badly  ',
        photoUrls: ['https://x/0.jpg', 'https://x/1.jpg'],
        address: ' Nasr City ',
        location: null,
        date: 'Today',
        time: '9:00 AM',
        technicianId: null,
        technicianName: null,
      },
      'Shahd',
      NOW
    );
    expect(created).toMatchObject({
      id: 'abc',
      status: 'pending',
      mine: true,
      description: 'Sink is leaking badly',
      address: 'Nasr City',
      photos: 2,
      customerName: 'Shahd',
      disputed: false,
      reviewed: false,
    });
  });
});

describe('My Requests tabs', () => {
  test('Active shows only my unfinished requests, Completed the rest', () => {
    const active = filterByTab(INITIAL_REQUESTS, 'Active').map((r) => r.id);
    const completed = filterByTab(INITIAL_REQUESTS, 'Completed').map((r) => r.id);
    expect(active).toEqual(['q1', 'q2']);
    expect(completed).toEqual(['q3', 'q4']);
  });

  test('a request can be cancelled only before the technician is on the way', () => {
    expect(canCancel({ ...waiting, status: 'pending' })).toBe(true);
    expect(canCancel({ ...waiting, status: 'on_the_way' })).toBe(false);
  });
});

describe('mergeIncoming (Realtime)', () => {
  const mine = INITIAL_REQUESTS[0];

  test('a new request from the other phone is added at the top', () => {
    const incoming = { ...mine, id: 'new-one' };
    expect(mergeIncoming([mine], incoming).map((r) => r.id)).toEqual(['new-one', mine.id]);
  });

  test('a newer copy replaces ours', () => {
    const incoming = { ...mine, status: 'on_the_way' as const, updatedAt: '2030-01-01T00:00:00+00:00' };
    expect(mergeIncoming([mine], incoming)).toEqual([incoming]);
  });

  test('an older copy does not undo a change made on this phone', () => {
    const local = { ...mine, updatedAt: '2030-01-01T10:00:00.000Z' };
    const incoming = { ...mine, status: 'cancelled' as const, updatedAt: '2030-01-01T09:00:00+00:00' };
    expect(mergeIncoming([local], incoming)).toEqual([local]);
  });
});
