// VIEW: New Request. Only shows the form; all state and logic is in useNewRequestViewModel.
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Text, View } from 'react-native';
import AppButton from '@/views/components/AppButton';
import BackButton from '@/views/components/BackButton';
import Chip from '@/views/components/Chip';
import Input from '@/views/components/Input';
import PhotoGrid from '@/views/components/PhotoGrid';
import Screen from '@/views/components/Screen';
import SectionTitle from '@/views/components/SectionTitle';
import { ErrorBanner, SuccessBanner } from '@/views/components/StateViews';
import { CATEGORIES } from '@/models/entities/Category';
import { MAX_PHOTOS } from '@/models/rules/validators';
import { DATES, TIME_SLOTS, useNewRequestViewModel } from '@/viewmodels/useNewRequestViewModel';

function ErrorText({ message }: { message?: string }) {
  return message ? <Text className="mb-2 text-xs text-rose-600">{message}</Text> : null;
}

export default function NewRequestScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ technicianId?: string; service?: string }>();
  const vm = useNewRequestViewModel(params.technicianId ?? null, params.service);

  const handleSubmit = async () => {
    const id = await vm.submit();
    if (id) router.replace({ pathname: '/requests/[id]', params: { id, created: '1' } });
  };

  return (
    <Screen title="New request">
      <BackButton />
      {vm.restoredDraft ? <SuccessBanner message="We kept the request you started earlier." /> : null}

      <Text className="mb-2 text-sm font-medium text-ink-soft">Service</Text>
      <View className="flex-row flex-wrap">
        {CATEGORIES.map((c) => (
          <Chip key={c.id} label={c.label} selected={vm.form.service === c.label} onPress={() => vm.setField('service', c.label)} />
        ))}
      </View>
      <ErrorText message={vm.errors.service} />

      <Input
        label="Describe the problem"
        value={vm.form.description}
        onChangeText={(t) => vm.setField('description', t)}
        placeholder="What is wrong? When did it start?"
        multiline
        maxLength={500}
        error={vm.errors.description}
      />

      <Text className="mb-2 text-sm font-medium text-ink-soft">Photos (optional, up to {MAX_PHOTOS})</Text>
      <PhotoGrid uris={vm.photos.map((p) => p.uri)} onRemove={vm.removePhoto} />
      {vm.canAddPhoto ? (
        <View className="flex-row">
          <AppButton title="Take photo" variant="secondary" onPress={vm.takePhoto} className="mr-2 flex-1" />
          <AppButton title="From gallery" variant="secondary" onPress={vm.pickFromGallery} className="flex-1" />
        </View>
      ) : null}
      <ErrorText message={vm.errors.photos} />

      <SectionTitle title="Location" />
      <Input
        label="Address"
        value={vm.form.address}
        onChangeText={(t) => vm.setField('address', t)}
        placeholder="Street, building, area, city"
        error={vm.errors.address}
      />

      <SectionTitle title="Date and time" />
      <View className="flex-row flex-wrap">
        {DATES.map((d) => (
          <Chip key={d} label={d} selected={vm.form.date === d} onPress={() => vm.setField('date', d)} />
        ))}
      </View>
      <ErrorText message={vm.errors.date} />
      <View className="flex-row flex-wrap">
        {TIME_SLOTS.map((t) => (
          <Chip key={t} label={t} selected={vm.form.time === t} onPress={() => vm.setField('time', t)} />
        ))}
      </View>
      <ErrorText message={vm.errors.time} />

      {vm.submitError ? <View className="mt-4"><ErrorBanner message={vm.submitError} /></View> : null}
      <AppButton
        title={vm.submitting ? 'Sending…' : 'Send request'}
        onPress={handleSubmit}
        disabled={vm.submitting}
        className="mt-4"
      />
    </Screen>
  );
}
