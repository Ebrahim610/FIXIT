import { Link } from 'expo-router';
import { Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import BrandHeader from '@/views/components/BrandHeader';
import Input from '@/views/components/Input';
import Screen from '@/views/components/Screen';
import Segmented from '@/views/components/Segmented';
import { ErrorBanner } from '@/views/components/StateViews';
import { useSignupViewModel } from '@/viewmodels/useSignupViewModel';

// VIEW: the Sign up form. Validation and the Supabase call live in the ViewModel.
export default function SignupScreen() {
  const vm = useSignupViewModel();
  const loading = vm.state.kind === 'loading';

  return (
    <Screen>
      <BrandHeader subtitle="Create your FixIt account" />

      {vm.state.kind === 'error' ? <ErrorBanner message={vm.state.message} /> : null}

      <Text className="mb-2 text-sm font-medium text-ink-soft">I am a</Text>
      <Segmented options={['Customer', 'Technician']} value={vm.accountType} onChange={vm.setAccountType} />

      <View className="mt-4">
        <Input label="Full name" value={vm.form.fullName} onChangeText={vm.change('fullName')} placeholder="Your name" error={vm.errors.fullName} />
        <Input label="Email" value={vm.form.email} onChangeText={vm.change('email')} placeholder="you@example.com" keyboardType="email-address" autoCapitalize="none" error={vm.errors.email} />
        <Input label="Phone number" value={vm.form.phone} onChangeText={vm.change('phone')} placeholder="01012345678" keyboardType="phone-pad" error={vm.errors.phone} />
        <Input label="Password" value={vm.form.password} onChangeText={vm.change('password')} placeholder="At least 6 characters" secureTextEntry error={vm.errors.password} />
        <Input label="Confirm password" value={vm.form.confirm} onChangeText={vm.change('confirm')} placeholder="Repeat your password" secureTextEntry error={vm.errors.confirm} />
      </View>

      <AppButton
        title={loading ? 'Creating account...' : 'Sign up'}
        onPress={vm.submit}
        disabled={loading}
        className="mt-2"
      />

      <View className="mt-5 flex-row justify-center">
        <Text className="text-ink-soft">Already have an account? </Text>
        <Link href="/login" className="font-semibold text-brand">Log in</Link>
      </View>
    </Screen>
  );
}
