import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, TextInput, View } from 'react-native';
import BackButton from '@/views/components/BackButton';
import Chip from '@/views/components/Chip';
import TechnicianMap from '@/views/components/TechnicianMap';
import Screen from '@/views/components/Screen';
import Segmented from '@/views/components/Segmented';
import { EmptyState, ErrorBanner } from '@/views/components/StateViews';
import AppButton from '@/views/components/AppButton';
import { CATEGORIES } from '@/models/entities/Category';
import { useTechnicianListViewModel } from '@/viewmodels/useTechnicianListViewModel';
import { colors } from '@/views/theme/tokens';
import TechnicianCard from '@/views/components/TechnicianCard';

export default function TechnicianListScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; category?: string }>();

  const vm = useTechnicianListViewModel(params.q ?? '', params.category ?? '');

  return (
    <Screen title="Technicians">
      <BackButton />

      <View className="mb-3 flex-row items-center rounded-xl border border-sand-dark bg-white px-3">
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput
          value={vm.search}
          onChangeText={vm.setSearch}
          placeholder="Search by name or service"
          placeholderTextColor={colors.placeholder}
          className="flex-1 px-2 py-3 text-base text-ink"
        />
      </View>

      <View className="flex-row flex-wrap">
        <Chip label="All" selected={vm.category === ''} onPress={() => vm.setCategory('')} />
        {CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.label} selected={vm.category === c.label} onPress={() => vm.setCategory(c.label)} />
        ))}
      </View>
      <View className="mb-3 flex-row">
        <Chip label="Available now" selected={vm.onlyAvailable} onPress={vm.toggleAvailable} />
        <Chip label="Rating 4.5+" selected={vm.topRated} onPress={vm.toggleTopRated} />
      </View>

      <Segmented options={['List', 'Map']} value={vm.view} onChange={vm.setView} />

      <Text className="my-3 text-sm text-ink-muted">{vm.results.length} technicians found · {vm.sortLabel}</Text>

      {vm.view === 'Map' ? (
        <TechnicianMap
          technicians={vm.results}
          myLocation={vm.myLocation}
          onSelect={(id) => router.push(`/technicians/${id}`)}
        />
      ) : null}

      {vm.locationNotice ? <Text className="mb-2 text-xs text-ink-muted">{vm.locationNotice}</Text> : null}
      {vm.offlineNotice ? <ErrorBanner message={vm.offlineNotice} /> : null}
      {vm.error ? (
        <>
          <ErrorBanner message={vm.error} />
          <AppButton title="Try again" variant="secondary" onPress={vm.reload} />
        </>
      ) : null}

      {vm.loading ? (
        <Text className="text-sm text-ink-muted">Loading technicians…</Text>
      ) : vm.results.length === 0 ? (
        <EmptyState title="No technicians found" message="Try another service or remove a filter." icon="search-outline" />
      ) : (
        vm.results.map((technician) => (
          <TechnicianCard
            key={technician.id}
            technician={technician}
            onPress={() => router.push(`/technicians/${technician.id}`)}
          />
        ))
      )}
    </Screen>
  );
}
