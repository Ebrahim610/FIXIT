// MODEL (data source): what the phone keeps in AsyncStorage (Lab 06 Part 2).
// AsyncStorage keeps text, so objects go in with JSON.stringify and come out with JSON.parse.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Review } from '@/models/entities/Review';
import { ServiceRequest } from '@/models/entities/ServiceRequest';
import { Technician } from '@/models/entities/Technician';
import { NewRequestForm } from '@/models/rules/validators';

const KEYS = {
  cache: 'fixit.cache.requests', // the last list read from the cloud
  draft: 'fixit.drafts', // a New Request form that was not sent yet
  reviews: 'fixit.cache.reviews.', // + technician id: the last reviews read for that technician
  technicians: 'fixit.cache.technicians', // the last technician list read from the cloud
};

async function readJson<T>(key: string): Promise<T | null> {
  const text = await AsyncStorage.getItem(key);
  if (text === null) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    await AsyncStorage.removeItem(key); // broken data: forget it instead of crashing
    return null;
  }
}

// ----- cache -----
export function loadCachedRequests() {
  return readJson<ServiceRequest[]>(KEYS.cache);
}

export async function cacheRequests(requests: ServiceRequest[]) {
  await AsyncStorage.setItem(KEYS.cache, JSON.stringify(requests));
}

// ----- technicians cache (the same for every user, so it stays on log out) -----
export function loadCachedTechnicians() {
  return readJson<Technician[]>(KEYS.technicians);
}

export async function cacheTechnicians(technicians: Technician[]) {
  await AsyncStorage.setItem(KEYS.technicians, JSON.stringify(technicians));
}

// ----- reviews cache: one key per technician -----
export function loadCachedReviews(technicianId: string) {
  return readJson<Review[]>(KEYS.reviews + technicianId);
}

export async function cacheReviews(technicianId: string, reviews: Review[]) {
  await AsyncStorage.setItem(KEYS.reviews + technicianId, JSON.stringify(reviews));
}

// ----- New Request draft -----
export type RequestDraft = NewRequestForm & { technicianId: string | null };

export function loadDraft() {
  return readJson<RequestDraft>(KEYS.draft);
}

export async function saveDraft(draft: RequestDraft) {
  await AsyncStorage.setItem(KEYS.draft, JSON.stringify(draft));
}

export async function clearDraft() {
  await AsyncStorage.removeItem(KEYS.draft);
}

// ----- log out: forget everything that belonged to the signed-in user -----
export async function clearUserData() {
  const keys = await AsyncStorage.getAllKeys();
  const reviewKeys = keys.filter((key) => key.startsWith(KEYS.reviews));
  await AsyncStorage.multiRemove([KEYS.cache, KEYS.draft, ...reviewKeys]);
}
