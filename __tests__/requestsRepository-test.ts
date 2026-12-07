// UNIT TEST 3: the Supabase repository, with a fake Supabase client (jest.mock, as in Lab 07).
// No internet is used: the test checks what the app sends and how it handles the answer.
import { INITIAL_REQUESTS } from '../test-data/requests';
import {
  changedColumns,
  fetchRequests,
  fromRow,
  insertRequest,
  toRow,
  updateRequest,
} from '../src/models/repositories/requestsRepository';

const mockUpsert = jest.fn();
const mockOrder = jest.fn();
const mockUpdate = jest.fn();
const mockEq = jest.fn();
const mockLte = jest.fn();
const mockSelectAfterUpdate = jest.fn();

jest.mock('../src/models/services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: () => ({
      upsert: (...args: unknown[]) => mockUpsert(...args),
      select: () => ({ order: (...args: unknown[]) => mockOrder(...args) }),
      update: (...args: unknown[]) => {
        mockUpdate(...args);
        return {
          eq: (...eqArgs: unknown[]) => {
            mockEq(...eqArgs);
            return {
              lte: (...lteArgs: unknown[]) => {
                mockLte(...lteArgs);
                return { select: () => mockSelectAfterUpdate() };
              },
            };
          },
        };
      },
    }),
  },
}));

beforeEach(() => {
  mockUpsert.mockReset();
  mockOrder.mockReset();
  mockUpdate.mockReset();
  mockEq.mockReset();
  mockLte.mockReset();
  mockSelectAfterUpdate.mockReset();
});

describe('requestsRepository', () => {
  test('a request survives the trip to a database row and back', () => {
    const request = INITIAL_REQUESTS[0];
    expect(fromRow(toRow(request))).toEqual(request);
  });

  test('insertRequest sends a new request with upsert on id, so a retry never makes a copy', async () => {
    mockUpsert.mockResolvedValue({ error: null });
    await insertRequest(toRow(INITIAL_REQUESTS[0]));
    expect(mockUpsert).toHaveBeenCalledWith(toRow(INITIAL_REQUESTS[0]), { onConflict: 'id' });
  });

  test('an error from Supabase is thrown, so the change stays in the offline queue', async () => {
    mockUpsert.mockResolvedValue({ error: { code: '42501', message: 'blocked by Row Level Security' } });
    await expect(insertRequest(toRow(INITIAL_REQUESTS[0]))).rejects.toMatchObject({ code: '42501' });
  });

  test('fetchRequests turns the rows into requests', async () => {
    mockOrder.mockResolvedValue({ data: [toRow(INITIAL_REQUESTS[1])], error: null });
    const result = await fetchRequests();
    expect(result).toEqual([INITIAL_REQUESTS[1]]);
  });

  test('changedColumns keeps only the columns that changed', () => {
    const before = INITIAL_REQUESTS[0];
    const after = { ...before, status: 'cancelled' as const, updatedAt: '2026-12-07T10:00:00.000Z' };
    expect(changedColumns(before, after)).toEqual({ status: 'cancelled', updated_at: '2026-12-07T10:00:00.000Z' });
  });

  test('updateRequest sends only the changes, and only over an older or equal copy', async () => {
    mockSelectAfterUpdate.mockResolvedValue({ data: [{ id: 'r1' }], error: null });
    const changes = { status: 'in_progress' as const, updated_at: '2026-12-07T10:00:00.000Z' };
    await expect(updateRequest('r1', changes, changes.updated_at)).resolves.toBe(true);
    expect(mockUpdate).toHaveBeenCalledWith(changes);
    expect(mockEq).toHaveBeenCalledWith('id', 'r1');
    expect(mockLte).toHaveBeenCalledWith('updated_at', changes.updated_at);
  });

  test('updateRequest answers false when Supabase has a newer change', async () => {
    mockSelectAfterUpdate.mockResolvedValue({ data: [], error: null });
    await expect(updateRequest('r1', { status: 'completed' }, '2026-12-07T09:00:00.000Z')).resolves.toBe(false);
  });
});
