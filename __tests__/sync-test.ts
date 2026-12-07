// UNIT TEST: the offline queue (Lab 06 Part 6), with SQLite and Supabase replaced by jest.mock.
import { syncPending, syncWhenOnline } from '../src/models/services/sync';

const mockLoadWaiting = jest.fn();
const mockMarkSynced = jest.fn();
const mockInsert = jest.fn();
const mockUpdate = jest.fn();

const mockAddListener = jest.fn();

jest.mock('@react-native-community/netinfo', () => ({
  addEventListener: (listener: unknown) => mockAddListener(listener),
}));
jest.mock('../src/models/services/db', () => ({
  loadWaiting: () => mockLoadWaiting(),
  markSynced: (...args: unknown[]) => mockMarkSynced(...args),
  queueChange: jest.fn(),
}));
jest.mock('../src/models/repositories/requestsRepository', () => ({
  insertRequest: (...args: unknown[]) => mockInsert(...args),
  updateRequest: (...args: unknown[]) => mockUpdate(...args),
}));

const NEW = { id: 'a', isNew: true, fields: { id: 'a', status: 'pending' }, updatedAt: '2026-12-07T09:00:00.000Z' };
const CHANGE = { id: 'b', isNew: false, fields: { status: 'completed' }, updatedAt: '2026-12-07T10:00:00.000Z' };

beforeEach(() => {
  jest.resetAllMocks();
  mockLoadWaiting.mockResolvedValue([NEW, CHANGE]);
});

describe('syncPending', () => {
  test('a new request is inserted, a change sends only its fields, and both are marked with the time sent', async () => {
    mockUpdate.mockResolvedValue(true);
    await expect(syncPending()).resolves.toBe(0);
    expect(mockInsert).toHaveBeenCalledWith(NEW.fields);
    expect(mockUpdate).toHaveBeenCalledWith('b', CHANGE.fields, CHANGE.updatedAt);
    // markSynced only matches this updated_at, so a change made while sending stays waiting
    expect(mockMarkSynced).toHaveBeenCalledWith('a', NEW.updatedAt);
    expect(mockMarkSynced).toHaveBeenCalledWith('b', CHANGE.updatedAt);
  });

  test('a change older than the one in Supabase is skipped and counted', async () => {
    mockUpdate.mockResolvedValue(false);
    await expect(syncPending()).resolves.toBe(1);
    expect(mockMarkSynced).toHaveBeenCalledWith('b', CHANGE.updatedAt);
  });

  test('offline: the error is thrown and nothing is marked synced', async () => {
    mockInsert.mockRejectedValue(new TypeError('Network request failed'));
    await expect(syncPending()).rejects.toThrow('Network request failed');
    expect(mockMarkSynced).not.toHaveBeenCalled();
  });

  test('a second sync waits for the first, so a change is never sent twice at once', async () => {
    mockUpdate.mockResolvedValue(true);
    await Promise.all([syncPending(), syncPending()]);
    const order = mockLoadWaiting.mock.invocationCallOrder[1];
    expect(order).toBeGreaterThan(mockMarkSynced.mock.invocationCallOrder[1]);
  });
});

describe('syncWhenOnline', () => {
  test('tells the screen when the phone goes offline, and sends the queue when it is back', async () => {
    mockLoadWaiting.mockResolvedValue([]);
    const onSynced = jest.fn();
    const onConnection = jest.fn();
    syncWhenOnline(onSynced, onConnection);
    const listener = mockAddListener.mock.calls[0][0];

    listener({ isConnected: false });
    expect(onConnection).toHaveBeenLastCalledWith(false);
    expect(mockLoadWaiting).not.toHaveBeenCalled();

    listener({ isConnected: true });
    expect(onConnection).toHaveBeenLastCalledWith(true);
    await new Promise((done) => setTimeout(done, 0));
    expect(onSynced).toHaveBeenCalledWith(0);
  });

  test('a connection that is not known yet is not shown as offline', () => {
    const onConnection = jest.fn();
    syncWhenOnline(jest.fn(), onConnection);
    mockAddListener.mock.calls[0][0]({ isConnected: null });
    expect(onConnection).toHaveBeenCalledWith(true);
  });
});
