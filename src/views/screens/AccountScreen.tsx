import { Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import Avatar from '@/views/components/Avatar';
import Card from '@/views/components/Card';
import InfoRow from '@/views/components/InfoRow';
import Screen from '@/views/components/Screen';
import { useAccountViewModel } from '@/viewmodels/useAccountViewModel';

// VIEW: the customer's account details and the Log out button.
export default function AccountScreen() {
  const vm = useAccountViewModel();
  const loading = vm.state.kind === 'loading';

  return (
    <Screen title="Account">
      <View className="mb-4 items-center">
        <Avatar name={vm.fullName || 'User'} size={72} />
        <Text className="mt-3 text-xl font-bold text-ink">{vm.fullName}</Text>
        <Text className="text-sm text-ink-muted">{vm.role}</Text>
      </View>

      <Card>
        <InfoRow icon="mail-outline" text={vm.email} />
        <InfoRow icon="call-outline" text={vm.phone} />
      </Card>

      <AppButton
        title={loading ? 'Logging out...' : 'Log out'}
        variant="danger"
        onPress={vm.logOut}
        disabled={loading}
        className="mt-6"
      />
    </Screen>
  );
}
