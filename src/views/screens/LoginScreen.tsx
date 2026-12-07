import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import BrandHeader from '@/views/components/BrandHeader';
import Input from '@/views/components/Input';
import Screen from '@/views/components/Screen';
import { ErrorBanner } from '@/views/components/StateViews';
import { useLoginViewModel } from '@/viewmodels/useLoginViewModel';

// VIEW: shows the form and passes taps to its ViewModel. The role comes from the account,
// so there is no Customer/Technician switch here any more.
export default function LoginScreen() {
  const vm = useLoginViewModel();
  const loading = vm.state.kind === 'loading';

  return (
    <Screen>
      <BrandHeader subtitle="Find a trusted technician near you" />

      {vm.state.kind === 'error' ? <ErrorBanner message={vm.state.message} /> : null}

      <Input
        label="Email"
        value={vm.email}
        onChangeText={vm.changeEmail}
        placeholder="you@example.com"
        keyboardType="email-address"
        autoCapitalize="none"
        error={vm.errors.email}
      />
      <Input
        label="Password"
        value={vm.password}
        onChangeText={vm.changePassword}
        placeholder="At least 6 characters"
        secureTextEntry
        error={vm.errors.password}
      />
      <AppButton
        title={loading ? 'Logging in...' : 'Log in'}
        onPress={vm.submit}
        disabled={loading}
        className="mt-2"
      />

      <View className="mt-5 flex-row justify-center">
        <Text className="text-ink-soft">New to FixIt? </Text>
        <Link href="/signup" className="font-semibold text-brand">Create an account</Link>
      </View>
    </Screen>
  );
}
