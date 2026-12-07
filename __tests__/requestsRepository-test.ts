// UNIT TEST 3: the Supabase repository, with a fake Supabase client (jest.mock, as in Lab 07).
// No internet is used: the test checks what the app sends and how it handles the answer.
import { INITIAL_REQUESTS } from '../src/models/sampleData/requests';
import { fetchRequests, fromRow, saveRequests, toRow } from '../src/models/repositories/requestsRepository';

const mockUpsert = jest.fn();
const mockOrder = jest.fn();

jest.mock('../src/models/services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: () => ({
      upsert: (...args: unknown[]) => mockUpsert(...args),
      select: () => ({ order: (...args: unknown[]) => mockOrder(...args) }),
    }),
  },
}));

beforeEach(() => {
  mockUpsert.mockReset();
  mockOrder.mockReset();
});

describe('requestsRepository', () => {
  test('a request survives the trip to a database row and back', () => {
    const request = INITIAL_REQUESTS[0];
    expect(fromRow(toRow(request))).toEqual(request);
  });

  test('saveRequests sends rows with upsert on id, so a retry never makes a copy', async () => {
    mockUpsert.mockResolvedValue({ error: null });
    await saveRequests([INITIAL_REQUESTS[0]]);
    expect(mockUpsert).toHaveBeenCalledWith([toRow(INITIAL_REQUESTS[0])], { onConflict: 'id' });
  });

  test('an error from Supabase is thrown, so the change stays in the offline queue', async () => {
    mockUpsert.mockResolvedValue({ error: { code: '42501', message: 'blocked by Row Level Security' } });
    await expect(saveRequests([INITIAL_REQUESTS[0]])).rejects.toMatchObject({ code: '42501' });
  });

  test('fetchRequests turns the rows into requests', async () => {
    mockOrder.mockResolvedValue({ data: [toRow(INITIAL_REQUESTS[1])], error: null });
    const result = await fetchRequests();
    expect(result).toEqual([INITIAL_REQUESTS[1]]);
  });
});
