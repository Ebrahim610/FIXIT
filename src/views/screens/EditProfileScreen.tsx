// VIEW: Edit Profile (technician). Only shows the form; all state and logic is in useEditProfileViewModel.
import { Text, View } from 'react-native';
import { CATEGORIES } from '@/models/entities/Category';
import { MAX_ABOUT_LENGTH } from '@/models/rules/validators';
import AppButton from '@/views/components/AppButton';
import BackButton from '@/views/components/BackButton';
import Chip from '@/views/components/Chip';
import Input from '@/views/components/Input';
import Screen from '@/views/components/Screen';
import { EmptyState, ErrorBanner, SuccessBanner } from '@/views/components/StateViews';
import { useEditProfileViewModel } from '@/viewmodels/useEditProfileViewModel';

export default function EditProfileScreen() {
  const vm = useEditProfileViewModel();
  const form = vm.form;

  if (!form) {
    return (
      <Screen>
        <BackButton label="Dashboard" />
        <EmptyState title="Loading your profile…" icon="person-outline" />
      </Screen>
    );
  }

  const saving = vm.state.kind === 'loading';

  return (
    <Screen title="Edit profile">
      <BackButton label="Dashboard" />
      <Text className="mb-3 text-sm text-ink-muted">Customers see this on your profile when they choose a technician.</Text>

      <Text className="mb-2 text-sm font-medium text-ink-soft">Services you offer</Text>
      <View className="flex-row flex-wrap">
        {CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.label} selected={form.services.includes(c.label)} onPress={() => vm.toggleService(c.label)} />
        ))}
      </View>
      {vm.errors.services ? <Text className="mb-3 text-xs text-rose-600">{vm.errors.services}</Text> : <View className="mb-3" />}

      <Input label="Area you cover" value={form.area} onChangeText={(v) => vm.setField('area', v)} placeholder="e.g. Nasr City" error={vm.errors.area} />
      <Input
        label="About you"
        value={form.about}
        onChangeText={(v) => vm.setField('about', v)}
        placeholder="What you fix, your experience, how you work"
        multiline
        maxLength={MAX_ABOUT_LENGTH}
        error={vm.errors.about}
      />
      <Input
        label="Starting price (EGP)"
        value={form.priceFrom}
        onChangeText={(v) => vm.setField('priceFrom', v)}
        keyboardType="numeric"
        placeholder="e.g. 150"
        error={vm.errors.priceFrom}
      />
      <Input
        label="Years of experience"
        value={form.experienceYears}
        onChangeText={(v) => vm.setField('experienceYears', v)}
        keyboardType="number-pad"
        error={vm.errors.experienceYears}
      />

      {vm.state.kind === 'success' ? <SuccessBanner message="Profile saved. Customers see the new details now." /> : null}
      {vm.state.kind === 'error' ? <ErrorBanner message={vm.state.message} /> : null}
      <AppButton title={saving ? 'Saving…' : 'Save profile'} onPress={vm.save} disabled={saving} />
    </Screen>
  );
}
