// VIEWMODEL for Edit Profile (technician, UC-11/UC-12): services, area, about,
// starting price and years of experience. The screen only shows what this hook returns.
import { useEffect, useState } from 'react';
import { Technician } from '@/models/entities/Technician';
import { FormErrors, hasErrors, TechnicianProfileForm, validateTechnicianProfile } from '@/models/rules/validators';
import { errorFeedback, successFeedback, tapFeedback } from '@/models/services/feedback';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';
import { useTechniciansStore } from '@/viewmodels/stores/useTechniciansStore';

type State = { kind: 'idle' } | { kind: 'loading' } | { kind: 'success' } | { kind: 'error'; message: string };

// the saved profile, as the form shows it
function toForm(me: Technician): TechnicianProfileForm {
  return {
    services: me.services,
    area: me.area,
    about: me.about,
    priceFrom: me.priceFrom > 0 ? String(me.priceFrom) : '',
    experienceYears: String(me.experienceYears),
  };
}

export function useEditProfileViewModel() {
  const myId = useSessionStore((s) => s.profile?.id);
  const me = useTechniciansStore((s) => s.technicians.find((t) => t.id === myId));
  const loadOnce = useTechniciansStore((s) => s.loadOnce);
  const saveProfile = useTechniciansStore((s) => s.saveProfile);

  // null until the user types: until then the form shows the saved profile
  const [edited, setEdited] = useState<TechnicianProfileForm | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [state, setState] = useState<State>({ kind: 'idle' });

  useEffect(() => {
    loadOnce();
  }, [loadOnce]);

  const form = edited ?? (me ? toForm(me) : null);

  const setField = (field: Exclude<keyof TechnicianProfileForm, 'services'>, value: string) => {
    if (!form) return;
    setEdited({ ...form, [field]: value });
    setErrors((current) => ({ ...current, [field]: undefined }));
    setState({ kind: 'idle' });
  };

  const toggleService = (service: string) => {
    if (!form) return;
    const services = form.services.includes(service)
      ? form.services.filter((s) => s !== service)
      : [...form.services, service];
    setEdited({ ...form, services });
    setErrors((current) => ({ ...current, services: undefined }));
    setState({ kind: 'idle' });
    tapFeedback();
  };

  const save = async () => {
    if (!form || !myId) return;
    const newErrors = validateTechnicianProfile(form);
    setErrors(newErrors);
    if (hasErrors(newErrors)) {
      errorFeedback();
      return;
    }

    setState({ kind: 'loading' });
    try {
      await saveProfile(myId, {
        services: form.services,
        area: form.area.trim(),
        about: form.about.trim(),
        priceFrom: Number(form.priceFrom),
        experienceYears: Number(form.experienceYears),
      });
      setEdited(null); // the store has the new profile now
      setState({ kind: 'success' });
      successFeedback();
    } catch (err: any) {
      const offline = String(err?.message).includes('Network request failed');
      setState({
        kind: 'error',
        message: offline ? 'You are offline. Connect to the internet and save again.' : err?.message ?? 'Could not save your profile.',
      });
      errorFeedback();
    }
  };

  return { form, errors, state, setField, toggleService, save };
}
