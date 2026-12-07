// MODEL (entity): a technician, read from the Supabase "technicians" and "profiles" tables.
export type Technician = {
  id: string; // the technician's user id (profiles.id)
  name: string;
  services: string[];
  rating: number;
  reviews: number;
  priceFrom: number; // EGP
  distanceKm: number | null; // filled once the phone's location is known (A8)
  latitude: number | null;
  longitude: number | null;
  available: boolean;
  verified: boolean; // approved by an admin
  experienceYears: number;
  jobsDone: number;
  area: string;
  about: string;
};
