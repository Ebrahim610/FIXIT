// VIEWMODEL for the New Request screen: holds the form state and every action.
// The screen only shows what this hook returns and calls its functions.
import * as Crypto from 'expo-crypto';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { searchTechnicians } from '@/models/rules/technicianSearch';
import { FormErrors, hasErrors, MAX_PHOTOS, NewRequestForm, validateNewRequest } from '@/models/rules/validators';
import { clearDraft, loadDraft, saveDraft } from '@/models/services/localStore';
import { uploadPhoto } from '@/models/repositories/requestsRepository';
import { useSessionStore } from '@/viewmodels/stores/useSessionStore';
import { useRequestsStore } from '@/viewmodels/stores/useRequestsStore';
import { useTechniciansStore } from '@/viewmodels/stores/useTechniciansStore';

export type PickedPhoto = { uri: string; base64: string };

export const DATES = ['Today', 'Tomorrow', 'In 3 days'];
export const TIME_SLOTS = ['9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM', '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM', '6:00 PM', '7:00 PM'];

const EMPTY_FORM: NewRequestForm = { service: '', description: '', address: '', date: '', time: '' };

export function useNewRequestViewModel(technicianId: string | null, presetService?: string) {
  const addRequest = useRequestsStore((s) => s.addRequest);
  const name = useSessionStore((s) => s.profile?.fullName ?? '');

  const [form, setForm] = useState<NewRequestForm>({ ...EMPTY_FORM, service: presetService ?? '' });
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);
  const [errors, setErrors] = useState<FormErrors>({});
  const [draftLoaded, setDraftLoaded] = useState(false);
  const [restoredDraft, setRestoredDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // camera permission, the same hook pattern as Lab 07
  const [permission, requestPermission] = ImagePicker.useCameraPermissions();

  // the technician list is needed to choose one when the customer did not pick a technician
  const loadTechnicians = useTechniciansStore((s) => s.loadOnce);
  useEffect(() => {
    loadTechnicians();
  }, [loadTechnicians]);

  // Restore an unsent form when the screen opens (only for the same technician).
  useEffect(() => {
    loadDraft()
      .then((draft) => {
        if (draft && draft.technicianId === technicianId && (draft.description || draft.address)) {
          setForm({ ...draft, service: presetService || draft.service });
          setRestoredDraft(true);
        }
      })
      .catch(() => {})
      .finally(() => setDraftLoaded(true));
  }, []);

  // Save the form on the phone after every change, so closing the app loses nothing.
  useEffect(() => {
    if (draftLoaded) saveDraft({ ...form, technicianId }).catch(() => {});
  }, [form, draftLoaded]);

  const setField = (field: keyof NewRequestForm, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  // ----- photos (device feature: camera) -----
  const addPhoto = (result: ImagePicker.ImagePickerResult) => {
    if (result.canceled) return; // the user closed the camera: nothing to do
    const asset = result.assets[0];
    if (!asset.base64) {
      setErrors((current) => ({ ...current, photos: 'Could not read this photo. Please try another one.' }));
      return;
    }
    setPhotos((current) => [...current, { uri: asset.uri, base64: asset.base64! }].slice(0, MAX_PHOTOS));
    setErrors((current) => ({ ...current, photos: undefined }));
  };

  const takePhoto = async () => {
    if (photos.length >= MAX_PHOTOS) return;
    try {
      let granted = permission?.granted ?? false;
      if (!granted) {
        const answer = await requestPermission();
        granted = answer.granted;
      }
      if (!granted) {
        setErrors((current) => ({ ...current, photos: 'FixIt needs the camera to take photos of the problem. Allow it in Settings, or choose from your gallery.' }));
        return;
      }
      const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], base64: true, quality: 0.5 });
      addPhoto(result);
    } catch (err) {
      // e.g. the iOS simulator has no camera
      setErrors((current) => ({ ...current, photos: 'The camera could not open on this device. Choose a photo from your gallery instead.' }));
    }
  };

  const pickFromGallery = async () => {
    if (photos.length >= MAX_PHOTOS) return;
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], base64: true, quality: 0.5 });
      addPhoto(result);
    } catch (err) {
      setErrors((current) => ({ ...current, photos: 'Could not open your photos. Please try again.' }));
    }
  };

  const removePhoto = (index: number) => {
    setPhotos((current) => current.filter((_, i) => i !== index));
  };

  // ----- send -----
  // Returns the new request id, or null when the form is not valid or sending failed.
  const submit = async (): Promise<string | null> => {
    const newErrors = validateNewRequest(form, photos.length);
    setErrors(newErrors);
    if (hasErrors(newErrors)) return null;

    // Every request goes to a real technician: the one the customer chose, or else the
    // nearest / best rated available technician who offers this service.
    const technicians = useTechniciansStore.getState().technicians;
    const technician = technicianId
      ? technicians.find((t) => t.id === technicianId)
      : searchTechnicians(technicians, { search: '', category: form.service, onlyAvailable: true, topRated: false })[0];
    if (!technician) {
      setSubmitError(
        technicianId
          ? 'Could not load this technician. Check your internet and try again.'
          : 'No technician is available for this service right now. Please try again later.'
      );
      return null;
    }

    setSubmitting(true);
    setSubmitError(null);
    try {
      const id = Crypto.randomUUID(); // the phone makes the id (Lab 06 Part 6)
      const photoUrls: string[] = [];
      for (let i = 0; i < photos.length; i++) {
        photoUrls.push(await uploadPhoto(id, i, photos[i].base64));
      }

      addRequest(
        {
          id,
          service: form.service,
          description: form.description,
          photoUrls,
          address: form.address,
          location: useTechniciansStore.getState().myLocation, // the phone's GPS, when allowed
          date: form.date,
          time: form.time,
          technicianId: technician.id,
          technicianName: technician.name,
        },
        name
      );
      await clearDraft();
      return id;
    } catch (err: any) {
      console.warn('Sending the request failed:', err?.message);
      setSubmitError(
        photos.length > 0
          ? 'Could not upload your photos. Check your internet connection and try again, or remove the photos.'
          : 'Could not send your request. Please try again.'
      );
      return null;
    } finally {
      setSubmitting(false);
    }
  };

  return {
    form,
    setField,
    errors,
    photos,
    takePhoto,
    pickFromGallery,
    removePhoto,
    canAddPhoto: photos.length < MAX_PHOTOS,
    restoredDraft,
    submitting,
    submitError,
    submit,
  };
}
