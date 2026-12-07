// MODEL (repository): reads technicians from Supabase, and keeps a copy on the phone
// so the list still opens without internet (Lab 06).
import { Technician } from '@/models/entities/Technician';
import { cacheTechnicians, loadCachedTechnicians } from '@/models/services/localStore';
import { supabase } from '@/models/services/supabase';

// One row of public.technicians, with the name from public.profiles.
type TechnicianRow = {
  id: string;
  area: string | null;
  about: string | null;
  services: string[];
  price_from: number | string | null;
  experience_years: number;
  available: boolean;
  verified: boolean;
  rating: number | string;
  jobs_done: number;
  latitude: number | null;
  longitude: number | null;
  profiles: { full_name: string } | null;
};

export function fromTechnicianRow(row: TechnicianRow): Technician {
  return {
    id: row.id,
    name: row.profiles?.full_name ?? 'Technician',
    services: row.services ?? [],
    rating: Number(row.rating) || 0,
    reviews: 0,
    priceFrom: Number(row.price_from) || 0,
    distanceKm: null,
    latitude: row.latitude,
    longitude: row.longitude,
    available: row.available,
    verified: row.verified,
    experienceYears: row.experience_years,
    jobsDone: row.jobs_done,
    area: row.area ?? '',
    about: row.about ?? '',
  };
}

// Returns the technicians and whether they came from the phone's saved copy.
export async function fetchTechnicians(): Promise<{ technicians: Technician[]; fromCache: boolean }> {
  try {
    if (!supabase) throw new Error('not configured');
    const { data, error } = await supabase
      .from('technicians')
      .select('*, profiles(full_name)')
      .order('rating', { ascending: false });
    if (error) throw error;

    const technicians = (data as TechnicianRow[]).map(fromTechnicianRow);
    await cacheTechnicians(technicians);
    return { technicians, fromCache: false };
  } catch (err) {
    const cached = await loadCachedTechnicians();
    if (cached) return { technicians: cached, fromCache: true };
    throw err;
  }
}

// A technician turns "Available for work" on or off. RLS lets them change only their own row.
export async function saveAvailability(technicianId: string, available: boolean) {
  if (!supabase) throw new Error('not configured');
  const { error } = await supabase.from('technicians').update({ available }).eq('id', technicianId);
  if (error) throw error;
}
