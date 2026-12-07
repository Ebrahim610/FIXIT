// EXTRA UNIT TEST: the review form rules, and the review repository with a fake Supabase client
// (jest.mock, as in Lab 07). No internet is used.
import { addReview, fromRow, replyToReview, ReviewRow } from '../src/models/repositories/reviewRepository';
import { hasErrors, validateReply, validateReview } from '../src/models/rules/validators';

const mockUpsert = jest.fn();
const mockUpdateSelect = jest.fn();

jest.mock('../src/models/services/supabase', () => ({
  isSupabaseConfigured: true,
  supabase: {
    from: () => ({
      upsert: (...args: unknown[]) => mockUpsert(...args),
      update: () => ({ eq: () => ({ select: () => mockUpdateSelect() }) }),
    }),
  },
}));

const row: ReviewRow = {
  id: 'r1',
  request_id: 'job-1',
  technician_id: 'tech-1',
  customer_name: 'Laila Mostafa',
  rating: 5,
  tags: ['On time'],
  comment: 'Fixed the leak quickly.',
  reply: null,
  created_at: '2026-12-01T10:00:00.000Z',
};

beforeEach(() => {
  mockUpsert.mockReset();
  mockUpdateSelect.mockReset();
});

describe('validateReview', () => {
  test('a rating with no comment is fine', () => {
    expect(hasErrors(validateReview(4, ''))).toBe(false);
  });

  test('no rating gives a message', () => {
    expect(validateReview(0, 'Great').rating).toBe('Please choose a star rating.');
  });

  test('a low rating needs a comment that says what went wrong', () => {
    expect(validateReview(2, 'bad').comment).toMatch('what went wrong');
    expect(hasErrors(validateReview(2, 'Arrived two hours late.'))).toBe(false);
  });

  test('an empty reply is refused', () => {
    expect(validateReply('   ')).toBe('Reply is required.');
    expect(validateReply('Thank you!')).toBeUndefined();
  });
});

describe('reviewRepository', () => {
  test('a row becomes a review with separate rating, tags and comment', () => {
    expect(fromRow(row)).toEqual({
      id: 'r1',
      requestId: 'job-1',
      technicianId: 'tech-1',
      customerName: 'Laila Mostafa',
      rating: 5,
      tags: ['On time'],
      comment: 'Fixed the leak quickly.',
      reply: null,
      createdAt: '2026-12-01T10:00:00.000Z',
    });
  });

  test('sending a review twice never makes a second one', async () => {
    mockUpsert.mockResolvedValue({ error: null });
    await addReview({ requestId: 'job-1', technicianId: 'tech-1', rating: 5, tags: [], comment: null });
    expect(mockUpsert).toHaveBeenCalledWith(
      { request_id: 'job-1', technician_id: 'tech-1', rating: 5, tags: [], comment: null },
      { onConflict: 'request_id', ignoreDuplicates: true }
    );
  });

  test('a review blocked by Row Level Security gives a clear message', async () => {
    mockUpsert.mockResolvedValue({ error: { code: '42501', message: 'new row violates row-level security policy' } });
    await expect(addReview({ requestId: 'job-1', technicianId: 'tech-1', rating: 5, tags: [], comment: null })).rejects.toThrow(
      'Only the customer of a completed job can review it.'
    );
  });

  test('a reply that changed no row (not your review) is an error', async () => {
    mockUpdateSelect.mockResolvedValue({ data: [], error: null });
    await expect(replyToReview('r1', 'Thanks')).rejects.toThrow('You can only reply to reviews of your own jobs.');
  });

  test('a saved reply comes back as the updated review', async () => {
    mockUpdateSelect.mockResolvedValue({ data: [{ ...row, reply: 'Thanks' }], error: null });
    expect((await replyToReview('r1', 'Thanks')).reply).toBe('Thanks');
  });
});
