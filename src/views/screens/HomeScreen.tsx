import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { Pressable, Text, TextInput, View } from 'react-native';
import Card from '@/views/components/Card';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import StatusBadge from '@/views/components/StatusBadge';
import { CATEGORIES } from '@/models/entities/Category';
import { ErrorBanner } from '@/views/components/StateViews';
import TechnicianCard from '@/views/components/TechnicianCard';
import { colors } from '@/views/theme/tokens';
import AppButton from '@/views/components/AppButton';
import { useHomeViewModel } from '@/viewmodels/useHomeViewModel';

export default function HomeScreen() {
  const router = useRouter();
  const vm = useHomeViewModel();
  const activeRequest = vm.activeRequest;

  const goToTechnicians = (query: string, category?: string) => {
    router.push({ pathname: '/technicians', params: { q: query, category: category ?? '' } });
  };

  return (
    <Screen>
      <View className="rounded-3xl bg-brand p-5">
        <Text className="text-sm text-brand-light">Welcome back</Text>
        <Text className="mb-4 text-2xl font-bold text-white">{vm.firstName}</Text>

        <View className="flex-row items-center rounded-2xl bg-white px-3">
          <Ionicons name="search" size={18} color={colors.muted} />
          <TextInput
            value={vm.search}
            onChangeText={vm.setSearch}
            onSubmitEditing={() => goToTechnicians(vm.search)}
            placeholder="Search a service or technician"
            placeholderTextColor={colors.placeholder}
            returnKeyType="search"
            className="flex-1 px-2 py-3 text-base text-ink"
          />
        </View>
      </View>

      {activeRequest ? (
        <Card onPress={() => router.push(`/requests/${activeRequest.id}`)} className="mt-5 border-brand-light bg-brand-light">
          <Text className="text-xs font-semibold uppercase text-brand">Active request</Text>
          <Text className="mt-1 text-base font-bold text-ink">{activeRequest.service}</Text>
          <Text className="mb-2 text-sm text-ink-soft">
            {activeRequest.date}, {activeRequest.time}
          </Text>
          <StatusBadge status={activeRequest.status} />
        </Card>
      ) : null}

      <SectionTitle title="Services" actionLabel="See all" onAction={() => goToTechnicians('')} />
      <View className="flex-row flex-wrap">
        {CATEGORIES.map((category) => (
          <Pressable
            key={category.id}
            onPress={() => goToTechnicians('', category.label)}
            className="mb-3 w-1/4 items-center">
            <View className="h-14 w-14 items-center justify-center rounded-2xl bg-brand-light">
              <Ionicons name={category.icon as keyof typeof Ionicons.glyphMap} size={26} color={colors.primaryDark} />
            </View>
            <Text className="mt-1 text-center text-xs text-ink-soft">{category.label}</Text>
          </Pressable>
        ))}
      </View>

      <SectionTitle title="Available now" actionLabel="View all" onAction={() => goToTechnicians('')} />
      {vm.offlineNotice ? <ErrorBanner message={vm.offlineNotice} /> : null}
      {vm.error ? (
        <>
          <ErrorBanner message={vm.error} />
          <AppButton title="Try again" variant="secondary" onPress={vm.reload} />
        </>
      ) : null}
      {vm.loading ? <Text className="text-sm text-ink-muted">Loading technicians…</Text> : null}
      {vm.availableTechnicians.map((technician) => (
        <TechnicianCard
          key={technician.id}
          technician={technician}
          onPress={() => router.push(`/technicians/${technician.id}`)}
        />
      ))}
    </Screen>
  );
}
