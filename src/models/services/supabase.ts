// MODEL (data source): the Supabase client, as in Lab 06 Part 5.
import 'react-native-url-polyfill/auto';
import { createClient } from '@supabase/supabase-js';
import 'expo-sqlite/localStorage/install';
import { largeSecureStore } from '@/models/services/largeSecureStore';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL;
const supabasePublishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

// Without the .env values the app still opens and uses the data saved on the phone.
export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

// Phase 1 kept the session in plain localStorage. Remove that old copy, so no readable token stays on the phone.
function removeOldPlainSession() {
  try {
    const projectRef = new URL(supabaseUrl!).hostname.split('.')[0];
    localStorage.removeItem(`sb-${projectRef}-auth-token`);
  } catch {
    // nothing to remove
  }
}

if (isSupabaseConfigured) removeOldPlainSession();

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabasePublishableKey!, {
      auth: {
        storage: largeSecureStore, // encrypted session (A2)
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
      },
    })
  : null;
