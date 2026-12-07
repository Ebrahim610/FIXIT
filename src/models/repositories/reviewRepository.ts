// MODEL (data source): every Supabase call for reviews lives here (table public.reviews, 03_reviews.sql).
// The database checks who may write: only the customer of a completed job reviews it,
// only that technician replies, and a trigger keeps the technician's rating up to date.
import { NewReview, Review } from '@/models/entities/Review';
import { isSupabaseConfigured, supabase } from '@/models/services/supabase';

// One row of public.reviews (snake_case, like Postgres).
export type ReviewRow = {
  id: string;
  request_id: string;
  technician_id: string;
  customer_name: string;
  rating: number;
  tags: string[];
  comment: string | null;
  reply: string | null;
  created_at: string;
};

export function fromRow(row: ReviewRow): Review {
  return {
    id: row.id,
    requestId: row.request_id,
    technicianId: row.technician_id,
    customerName: row.customer_name,
    rating: row.rating,
    tags: row.tags ?? [],
    comment: row.comment,
    reply: row.reply,
    createdAt: row.created_at,
  };
}

function client() {
  if (!isSupabaseConfigured || !supabase) {
    throw new Error('The online database is not set up yet. Add the Supabase keys to the .env file.');
  }
  return supabase;
}

// Turn a Supabase error code into a message the user understands (Lab 06 section I).
function reviewError(error: { code?: string; message: string }) {
  if (error.code === '42501') return new Error('Only the customer of a completed job can review it.');
  if (error.message.includes('Network request failed')) {
    return new Error('You are offline. Check your internet connection and try again.');
  }
  return new Error('Something went wrong with the reviews. Please try again.');
}

// A technician's reviews, newest first.
export async function fetchReviews(technicianId: string): Promise<Review[]> {
  const { data, error } = await client()
    .from('reviews')
    .select('*')
    .eq('technician_id', technicianId)
    .order('created_at', { ascending: false });
  if (error) throw reviewError(error);
  return (data as ReviewRow[]).map(fromRow);
}

// One review per job (request_id is unique). If the answer was lost and the customer presses again,
// ignoreDuplicates makes the second send do nothing instead of failing.
export async function addReview(review: NewReview) {
  const { error } = await client().from('reviews').upsert(
    {
      request_id: review.requestId,
      technician_id: review.technicianId,
      rating: review.rating,
      tags: review.tags,
      comment: review.comment,
    },
    { onConflict: 'request_id', ignoreDuplicates: true }
  );
  if (error) throw reviewError(error);
}

// A blocked update is not an error in Supabase: it changes no rows. So ask for the row back and check it.
export async function replyToReview(id: string, reply: string): Promise<Review> {
  const { data, error } = await client().from('reviews').update({ reply }).eq('id', id).select();
  if (error) throw reviewError(error);
  if (!data || data.length === 0) throw new Error('You can only reply to reviews of your own jobs.');
  return fromRow(data[0] as ReviewRow);
}
