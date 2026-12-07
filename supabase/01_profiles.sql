-- 01_profiles.sql  (Member A: Abdelrahman)
-- Profiles for every signed-up user and the technicians customers can browse.

-- One row per user, created automatically when someone signs up.
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null check (char_length(full_name) > 0),
  phone      text check (phone is null or phone ~ '^01[0125][0-9]{8}$'),
  role       text not null default 'customer'
             check (role in ('customer', 'technician', 'admin')),
  created_at timestamptz not null default now()
);

-- Extra details for users whose role is technician.
create table public.technicians (
  id               uuid primary key references public.profiles (id) on delete cascade,
  area             text,
  about            text,
  services         text[] not null default '{}',
  price_from       numeric(8, 2) check (price_from is null or price_from > 0),
  experience_years integer not null default 0 check (experience_years >= 0),
  available        boolean not null default true,
  verified         boolean not null default false,
  rating           numeric(2, 1) not null default 0 check (rating between 0 and 5),
  jobs_done        integer not null default 0 check (jobs_done >= 0),
  latitude         double precision,
  longitude        double precision,
  updated_at       timestamptz not null default now()
);

create index technicians_available_idx on public.technicians (available);

-- Row level security
alter table public.profiles    enable row level security;
alter table public.technicians enable row level security;

-- Profiles: you see your own profile and the profiles of technicians.
create policy "Read own profile or technician profiles"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()) or role = 'technician');

create policy "Update own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Technicians: every signed-in user can browse them; a technician edits only their own row.
create policy "Signed-in users read technicians"
  on public.technicians for select to authenticated
  using (true);

create policy "Technician updates own row"
  on public.technicians for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- Column limits: users can never change role, verified, rating or jobs_done themselves.
revoke insert, update, delete on public.profiles    from anon, authenticated;
revoke insert, update, delete on public.technicians from anon, authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant update (area, about, services, price_from, experience_years, available, latitude, longitude)
  on public.technicians to authenticated;

-- Create the profile (and technician row) when someone signs up.
-- The app sends full_name, phone and role in options.data of supabase.auth.signUp().
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_role text := coalesce(new.raw_user_meta_data ->> 'role', 'customer');
begin
  if new_role not in ('customer', 'technician') then
    new_role := 'customer';  -- admin is only ever set by hand in the dashboard
  end if;

  insert into public.profiles (id, full_name, phone, role)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'full_name', ''), 'New user'),
    nullif(new.raw_user_meta_data ->> 'phone', ''),
    new_role
  );

  if new_role = 'technician' then
    insert into public.technicians (id) values (new.id);
  end if;

  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Keep updated_at current on technician edits.
create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

revoke execute on function public.touch_updated_at() from public, anon, authenticated;

create trigger technicians_touch_updated_at
  before update on public.technicians
  for each row execute function public.touch_updated_at();
