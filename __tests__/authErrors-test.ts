import { friendlyAuthError, NOT_CONFIGURED } from '@/models/rules/authErrors';

describe('friendlyAuthError', () => {
  it('explains a wrong email or password', () => {
    expect(friendlyAuthError('Invalid login credentials')).toBe('Wrong email or password.');
  });

  it('explains an email that is already used', () => {
    expect(friendlyAuthError('User already registered')).toBe('This email is already registered. Try logging in.');
  });

  it('explains a missing internet connection', () => {
    expect(friendlyAuthError('TypeError: Network request failed')).toBe('No internet connection. Check it and try again.');
  });

  it('explains a missing .env', () => {
    expect(friendlyAuthError(NOT_CONFIGURED)).toContain('.env');
  });

  it('falls back to a general message', () => {
    expect(friendlyAuthError(undefined)).toBe('Something went wrong. Please try again.');
  });
});
