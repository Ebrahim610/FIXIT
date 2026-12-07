-- 03_reviews.sql  (Member: Ebrahim)
-- Customer reviews of finished jobs, the technician's reply, and the technician's rating.
-- Run after 01_profiles.sql and 02_secure_requests.sql: it needs requests.customer_id
-- and requests.technician_id as profile ids (task A3).

-- One review per job.
create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  request_id    text not null unique references public.requests (id) on delete cascade,
  technician_id uuid not null references public.technicians (id) on delete cascade,
  customer_id   uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  customer_name text not null default '',   -- filled by the trigger below, from the customer's profile
  rating        smallint not null check (rating between 1 and 5),
  tags          text[] not null default '{}',
  comment       text check (comment is null or char_length(comment) <= 500),
  reply         text check (reply is null or char_length(reply) between 1 and 500),
  created_at    timestamptz not null default now()
);

create index reviews_technician_idx on public.reviews (technician_id, created_at desc);

-- Row level security
alter table public.reviews enable row level security;

-- Every signed-in user can read reviews (customers choose a technician with them).
create policy "Signed-in users read reviews"
  on public.reviews for select to authenticated
  using (true);

-- Only the customer of a completed job, for that job's technician.
create policy "Customer reviews own completed job"
  on public.reviews for insert to authenticated
  with check (
    customer_id = (select auth.uid())
    and exists (
      select 1 from public.requests r
      where r.id = request_id
        and r.customer_id = (select auth.uid())
        and r.technician_id = reviews.technician_id::text  -- requests.technician_id is text
        and r.status = 'completed'
    )
  );

-- Only the reviewed technician, and only the reply column (see the grants below).
create policy "Technician replies to own reviews"
  on public.reviews for update to authenticated
  using (technician_id = (select auth.uid()))
  with check (technician_id = (select auth.uid()));

-- Column limits: a review cannot be edited or deleted, a technician can only write the reply.
revoke insert, update, delete on public.reviews from anon, authenticated;
grant insert (request_id, technician_id, rating, tags, comment) on public.reviews to authenticated;
grant update (reply) on public.reviews to authenticated;

-- The customer's name comes from their profile, so nobody can post under another name.
-- (Technicians cannot read customer profiles, so the name is kept on the review.)
create function public.fill_review_customer_name()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select p.full_name into new.customer_name
  from public.profiles p
  where p.id = new.customer_id;
  return new;
end;
$$;

revoke execute on function public.fill_review_customer_name() from public, anon, authenticated;

create trigger reviews_fill_customer_name
  before insert on public.reviews
  for each row execute function public.fill_review_customer_name();

-- Keep technicians.rating equal to the average of their reviews.
-- security definer: users may not change rating themselves (01_profiles.sql), so the trigger does it.
create function public.update_technician_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  tech uuid := coalesce(new.technician_id, old.technician_id);
begin
  update public.technicians t
  set rating = coalesce((select round(avg(r.rating), 1) from public.reviews r where r.technician_id = tech), 0)
  where t.id = tech;
  return null;
end;
$$;

revoke execute on function public.update_technician_rating() from public, anon, authenticated;

create trigger reviews_update_rating
  after insert or delete or update of rating on public.reviews
  for each row execute function public.update_technician_rating();
