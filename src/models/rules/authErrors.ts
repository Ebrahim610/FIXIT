// MODEL (rule): turns raw Supabase / network errors into messages a user can act on.
// Kept as a pure function so it can be unit tested without the network.

export const NOT_CONFIGURED = 'NOT_CONFIGURED';

export function friendlyAuthError(raw: string | undefined | null): string {
  const message = (raw ?? '').toLowerCase();

  if (message === NOT_CONFIGURED.toLowerCase()) {
    return 'The app is not connected to the server. Check the .env file.';
  }
  if (message.includes('invalid login credentials')) {
    return 'Wrong email or password.';
  }
  if (message.includes('already registered') || message.includes('already been registered')) {
    return 'This email is already registered. Try logging in.';
  }
  if (message.includes('email not confirmed')) {
    return 'Please confirm your email first, then log in.';
  }
  if (message.includes('password should be') || message.includes('weak password')) {
    return 'Password must be at least 6 characters.';
  }
  if (message.includes('rate limit') || message.includes('too many')) {
    return 'Too many attempts. Wait a minute and try again.';
  }
  if (message.includes('network') || message.includes('fetch') || message.includes('timed out')) {
    return 'No internet connection. Check it and try again.';
  }
  return 'Something went wrong. Please try again.';
}
