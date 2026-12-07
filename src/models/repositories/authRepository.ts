// MODEL (repository): every Supabase Auth call lives here (Lab 06 Part 5).
// ViewModels call these functions; screens never talk to Supabase directly.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Profile, Role, SignUpInput } from '@/models/entities/Profile';
import { friendlyAuthError, NOT_CONFIGURED } from '@/models/rules/authErrors';
import { supabase } from '@/models/services/supabase';

const PROFILE_KEY = 'fixit.profile'; // last profile, so the app still knows the role offline

function client() {
  if (!supabase) throw new Error(NOT_CONFIGURED);
  return supabase;
}

// Runs a Supabase call and replaces any error with a friendly message.
async function run<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (err: any) {
    throw new Error(friendlyAuthError(err?.message));
  }
}

export function signUp(input: SignUpInput) {
  return run(async () => {
    const { data, error } = await client().auth.signUp({
      email: input.email.trim(),
      password: input.password,
      // The database trigger reads these and creates the profile row.
      options: { data: { full_name: input.fullName.trim(), phone: input.phone.trim(), role: input.role } },
    });
    if (error) throw error;
    if (!data.session) throw new Error('email not confirmed');
  });
}

export function signIn(email: string, password: string) {
  return run(async () => {
    const { error } = await client().auth.signInWithPassword({ email: email.trim(), password });
    if (error) throw error;
  });
}

export async function signOut() {
  await AsyncStorage.removeItem(PROFILE_KEY).catch(() => {});
  if (supabase) await supabase.auth.signOut();
}

// Reads the user's profile. Offline, it falls back to the copy saved on the phone.
export async function fetchProfile(userId: string): Promise<Profile> {
  try {
    const { data, error } = await client()
      .from('profiles')
      .select('id, full_name, phone, role')
      .eq('id', userId)
      .single();
    if (error) throw error;

    const profile: Profile = {
      id: data.id,
      fullName: data.full_name,
      phone: data.phone,
      role: data.role as Role,
    };
    await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    return profile;
  } catch (err) {
    const saved = await AsyncStorage.getItem(PROFILE_KEY);
    if (saved) {
      const profile = JSON.parse(saved) as Profile;
      if (profile.id === userId) return profile;
    }
    throw err;
  }
}

// Calls back with the user id and email whenever someone signs in or out (and once at start).
// Returns the function that stops listening.
export function onAuthChange(callback: (userId: string | null, email: string | null) => void): () => void {
  if (!supabase) {
    callback(null, null);
    return () => {};
  }
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    // setTimeout: Supabase asks not to call other Supabase functions inside this callback
    setTimeout(() => callback(session?.user.id ?? null, session?.user.email ?? null), 0);
  });
  return () => data.subscription.unsubscribe();
}

// The id of the user signed in on this phone, or null. Read from the saved session, so it works offline.
export async function currentUserId(): Promise<string | null> {
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}
