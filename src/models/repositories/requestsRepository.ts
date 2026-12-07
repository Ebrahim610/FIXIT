// MODEL (data source): every Supabase call for service requests lives here.
// Screens and ViewModels never write supabase.from(...) themselves.
import { decode } from 'base64-arraybuffer';
import { ServiceRequest } from '@/models/entities/ServiceRequest';
import { photoPath } from '@/models/rules/photoPath';
import { isSupabaseConfigured, supabase } from '@/models/services/supabase';

export const PHOTO_BUCKET = 'request-photos';

// One row of the Supabase table public.requests (snake_case, like Postgres).
export type RequestRow = {
  id: string;
  customer_id?: string; // set by Supabase to the signed-in user when the row is created
  mine: boolean; // old column, no longer trusted: "mine" is worked out from customer_id
  service: string;
  description: string;
  photo_urls: string[];
  address: string;
  latitude: number | null;
  longitude: number | null;
  date: string;
  time: string;
  status: ServiceRequest['status'];
  technician_id: string | null;
  technician_name: string | null;
  customer_name: string;
  estimate: ServiceRequest['estimate'] | null;
  disputed: boolean;
  dispute_reason: string | null;
  dispute_details: string | null;
  dispute_outcome?: string | null; // 06_admin_reports.sql
  reviewed: boolean;
  rejected_reason: string | null;
  updated_at: string;
};

export function toRow(r: ServiceRequest): RequestRow {
  return {
    id: r.id,
    mine: r.mine,
    service: r.service,
    description: r.description,
    photo_urls: r.photoUrls,
    address: r.address,
    latitude: r.location ? r.location.latitude : null,
    longitude: r.location ? r.location.longitude : null,
    date: r.date,
    time: r.time,
    status: r.status,
    technician_id: r.technicianId,
    technician_name: r.technicianName,
    customer_name: r.customerName,
    estimate: r.estimate ?? null,
    disputed: r.disputed,
    dispute_reason: r.disputeReason ?? null,
    dispute_details: r.disputeDetails ?? null,
    // only sent once the admin wrote it, so a new request never sends a column the admin owns
    ...(r.disputeOutcome !== undefined ? { dispute_outcome: r.disputeOutcome } : {}),
    reviewed: r.reviewed,
    rejected_reason: r.rejectedReason ?? null,
    updated_at: r.updatedAt,
  };
}

// userId = who is signed in on this phone. A request is "mine" when that user created it.
export function fromRow(row: RequestRow, userId: string | null = null): ServiceRequest {
  const photoUrls = row.photo_urls ?? [];
  return {
    id: row.id,
    mine: userId !== null && row.customer_id !== undefined ? row.customer_id === userId : row.mine,
    service: row.service,
    description: row.description,
    photos: photoUrls.length,
    photoUrls,
    address: row.address,
    location: row.latitude !== null && row.longitude !== null ? { latitude: row.latitude, longitude: row.longitude } : null,
    date: row.date,
    time: row.time,
    status: row.status,
    technicianId: row.technician_id,
    technicianName: row.technician_name,
    customerName: row.customer_name,
    estimate: row.estimate ?? undefined,
    disputed: row.disputed,
    disputeReason: row.dispute_reason ?? undefined,
    disputeDetails: row.dispute_details ?? undefined,
    disputeOutcome: row.dispute_outcome ?? undefined,
    reviewed: row.reviewed,
    rejectedReason: row.rejected_reason ?? undefined,
    updatedAt: row.updated_at,
  };
}

function client() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('The online database is not set up yet. Add the Supabase keys to the .env file.');
  }
  return supabase;
}

// Read this user's requests, newest change first.
// userId = who is signed in. Row Level Security returns only rows this user created or is the technician of.
export async function fetchRequests(userId: string | null = null): Promise<ServiceRequest[]> {
  const { data, error } = await client().from('requests').select('*').order('updated_at', { ascending: false });
  if (error) throw error;
  return (data as RequestRow[]).map((row) => fromRow(row, userId));
}

// The columns that differ between two versions of a request (updated_at always differs after a change).
// Only these are sent, so a change never overwrites a column the other phone changed.
export function changedColumns(before: ServiceRequest, after: ServiceRequest): Partial<RequestRow> {
  const old = toRow(before);
  return Object.fromEntries(
    Object.entries(toRow(after)).filter(([key, value]) => JSON.stringify(value) !== JSON.stringify(old[key as keyof RequestRow])),
  );
}

// A new request, made on this phone.
// upsert on id (Lab 06 Part 6): sending the same request twice updates one row, it never makes a copy.
export async function insertRequest(row: Partial<RequestRow>) {
  const { error } = await client().from('requests').upsert(row, { onConflict: 'id' });
  if (error) throw error;
}

// A change of a request that is already in Supabase: only the changed columns,
// and only if Supabase has no newer change (its updated_at is not after ours).
// Answers false when the change was skipped because another phone changed the request later.
export async function updateRequest(id: string, changes: Partial<RequestRow>, changedAt: string) {
  const { data, error } = await client()
    .from('requests')
    .update(changes)
    .eq('id', id)
    .lte('updated_at', changedAt)
    .select('id');
  if (error) throw error;
  return data.length > 0;
}

// Live updates (Lab 06 Part 5): onChange gets every request row that is added or changed.
// Row Level Security decides which rows this user hears about.
// Returns the cleanup that removes the channel.
export function listenToRequests(onChange: (row: RequestRow) => void) {
  if (!isSupabaseConfigured || !supabase) return () => {};
  const db = supabase;
  const channel = db
    .channel('requests-changes')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'requests' }, (payload) => {
      if (payload.eventType !== 'DELETE') onChange(payload.new as RequestRow);
    })
    .subscribe();
  return () => {
    db.removeChannel(channel);
  };
}

// The phone number of a job's customer, for the technician's Call button.
// Technicians cannot read customer profiles, so a database function (08_customer_phone.sql) answers,
// and only for the job's own technician while the job is not finished. null = no number to show.
export async function fetchCustomerPhone(requestId: string): Promise<string | null> {
  const { data, error } = await client().rpc('customer_phone', { request_id: requestId });
  if (error) throw error;
  return data;
}

// Upload one photo (base64 from the image picker) and return where it is saved (Lab 06 section G).
// The bucket is private (A3), so we keep the path, not a public link.
export async function uploadPhoto(requestId: string, index: number, base64: string): Promise<string> {
  const path = `${requestId}/${index}.jpg`;
  const { error } = await client()
    .storage.from(PHOTO_BUCKET)
    .upload(path, decode(base64), { contentType: 'image/jpeg', upsert: true });
  if (error) throw error;
  return path;
}

export const SIGNED_LINK_SECONDS = 60 * 60; // a photo link works for one hour

// Signed links for saved photos. Storage RLS gives them only to the request's customer and technician.
export async function signPhotoUrls(stored: string[]): Promise<string[]> {
  const { data, error } = await client()
    .storage.from(PHOTO_BUCKET)
    .createSignedUrls(stored.map(photoPath), SIGNED_LINK_SECONDS);
  if (error) throw error;
  return data.flatMap((item) => (!item.error && item.signedUrl ? [item.signedUrl] : []));
}
