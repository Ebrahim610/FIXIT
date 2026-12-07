import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ReviewsProvider } from '@/context/reviews';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';

export default function RootLayout() {
  const status = useSessionStore((s) => s.status);
  const role = useSessionStore((s) => s.profile?.role);

  // listen to sign in / sign out for the whole life of the app
  useEffect(() => useSessionStore.getState().start(), []);

  // load the requests once, and send offline changes when the phone is back online
  useEffect(() => useRequestsStore.getState().startSync(), []);

  // Route guards: a screen is only reachable when its guard is true.
  // If a guard turns false (sign out, wrong role) the user is sent back to index,
  // which redirects to the right place.
  const signedOut = status === 'signedOut';
  const isTechnician = status === 'signedIn' && role === 'technician';
  const isCustomer = status === 'signedIn' && role !== 'technician';

  return (
    <SafeAreaProvider>
      <ReviewsProvider>
        <StatusBar style="dark" />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="index" />

          <Stack.Protected guard={signedOut}>
            <Stack.Screen name="login" />
            <Stack.Screen name="signup" />
          </Stack.Protected>

          <Stack.Protected guard={isCustomer}>
            <Stack.Screen name="(customer)" />
            <Stack.Screen name="technicians/index" />
            <Stack.Screen name="technicians/[id]" />
            <Stack.Screen name="request/new" />
            <Stack.Screen name="requests/[id]" />
            <Stack.Screen name="review/[id]" />
          </Stack.Protected>

          <Stack.Protected guard={isTechnician}>
            <Stack.Screen name="dashboard" />
            <Stack.Screen name="tech/jobs/[id]" />
          </Stack.Protected>
        </Stack>
      </ReviewsProvider>
    </SafeAreaProvider>
  );
}
