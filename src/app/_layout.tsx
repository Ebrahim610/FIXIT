import '../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ReviewsProvider } from '@/context/reviews';
import { SessionProvider } from '@/context/session';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';

export default function RootLayout() {
  // load the requests once, and send offline changes when the phone is back online
  useEffect(() => useRequestsStore.getState().startSync(), []);

  return (
    <SafeAreaProvider>
      <SessionProvider>
        <ReviewsProvider>
          <StatusBar style="dark" />
          <Stack screenOptions={{ headerShown: false }} />
        </ReviewsProvider>
      </SessionProvider>
    </SafeAreaProvider>
  );
}
