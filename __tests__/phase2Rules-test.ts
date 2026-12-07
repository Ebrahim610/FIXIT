// UNIT TESTS for E9, E11 and E12: directions link, the edit profile form, and admin reports.
import { INITIAL_REQUESTS } from '../test-data/requests';
import { toRow } from '../src/models/repositories/requestsRepository';
import { directionsUrl } from '../src/models/rules/directions';
import { isReportOpen, reportedRequests } from '../src/models/rules/requestRules';
import { hasErrors, TechnicianProfileForm, validateOutcome, validateTechnicianProfile } from '../src/models/rules/validators';

// toRow is a plain function; the Supabase client itself is not needed here
jest.mock('../src/models/services/supabase', () => ({ isSupabaseConfigured: false, supabase: null }));

describe('directionsUrl (E9)', () => {
  test('uses the point when the request has one', () => {
    expect(directionsUrl({ latitude: 30.05, longitude: 31.33 }, '12 Abbas St')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=30.05%2C31.33',
    );
  });

  test('falls back to the typed address', () => {
    expect(directionsUrl(null, '12 Abbas St, Nasr City')).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=12%20Abbas%20St%2C%20Nasr%20City',
    );
  });
});

describe('validateTechnicianProfile (E11)', () => {
  const good: TechnicianProfileForm = {
    services: ['Plumbing'],
    area: 'Nasr City',
    about: 'Licensed plumber, 9 years fixing leaks and heaters.',
    priceFrom: '150',
    experienceYears: '9',
  };

  test('a complete profile has no errors', () => {
    expect(hasErrors(validateTechnicianProfile(good))).toBe(false);
  });

  test('each field is checked', () => {
    const errors = validateTechnicianProfile({ services: [], area: ' ', about: 'short', priceFrom: '0', experienceYears: '2.5' });
    expect(errors.services).toBeDefined();
    expect(errors.area).toBeDefined();
    expect(errors.about).toBeDefined();
    expect(errors.priceFrom).toBeDefined();
    expect(errors.experienceYears).toBeDefined();
  });

  test('the starting price has an upper limit', () => {
    expect(validateTechnicianProfile({ ...good, priceFrom: '500000' }).priceFrom).toBeDefined();
  });
});

describe('admin reports (E12)', () => {
  const base = INITIAL_REQUESTS[0];
  const open = { ...base, id: 'open', disputed: true, updatedAt: '2026-01-01T00:00:00.000Z' };
  const closed = { ...base, id: 'closed', disputed: true, disputeOutcome: 'Refund of 100 EGP agreed.', updatedAt: '2026-06-01T00:00:00.000Z' };
  const normal = { ...base, id: 'normal', disputed: false };

  test('only reported requests are listed, open ones first', () => {
    expect(reportedRequests([closed, normal, open]).map((r) => r.id)).toEqual(['open', 'closed']);
  });

  test('a report is open until it has an outcome', () => {
    expect(isReportOpen(open)).toBe(true);
    expect(isReportOpen(closed)).toBe(false);
  });

  test('the outcome must say what was decided', () => {
    expect(validateOutcome('ok')).toBeDefined();
    expect(validateOutcome('Refund of 100 EGP agreed.')).toBeUndefined();
  });

  test('a new request never sends the outcome column, which only the admin may write', () => {
    expect(toRow(normal)).not.toHaveProperty('dispute_outcome');
    expect(toRow(closed).dispute_outcome).toBe('Refund of 100 EGP agreed.');
  });
});
