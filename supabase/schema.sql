-- FixIt: run this once in Supabase → SQL Editor → New query → Run.
-- (Same steps as Lab 06 Part 5, sections C, F and G.)

-- 1. The requests table -------------------------------------------------------
create table if not exists public.requests (
  id text primary key,                       -- made on the phone (Crypto.randomUUID), so a retry never makes a copy
  mine boolean not null default true,
  service text not null check (char_length(service) > 0),
  description text not null check (char_length(description) >= 10),
  photo_urls text[] not null default '{}',
  address text not null check (char_length(address) > 0),
  latitude double precision,
  longitude double precision,
  date text not null,
  time text not null,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'on_the_way', 'in_progress', 'completed', 'cancelled')),
  technician_id text,
  technician_name text,
  customer_name text not null,
  estimate jsonb,                            -- { "price": 350, "hours": 2, "decision": "waiting" }
  disputed boolean not null default false,
  dispute_reason text,
  dispute_details text,
  reviewed boolean not null default false,
  rejected_reason text,
  updated_at timestamptz not null default now()
);

-- 2. Row Level Security ---------------------------------------------------------
-- FixIt's login screen does not use Supabase Auth yet, so the app talks to Supabase
-- as the "anon" role. These policies let the app read and change requests, but never delete them.
-- When real sign-in is added, change "to anon" to "to authenticated" and check auth.uid() (Lab 06 section F).
alter table public.requests enable row level security;

-- let the app's role use the table at all (RLS policies below then decide which rows)
grant select, insert, update on public.requests to anon;

create policy "App can read requests" on public.requests
  for select to anon using (true);

create policy "App can add requests" on public.requests
  for insert to anon with check (true);

create policy "App can update requests" on public.requests
  for update to anon using (true) with check (true);

-- 3. Storage bucket for request photos (public: each photo has a fixed URL) -----
insert into storage.buckets (id, name, public)
values ('request-photos', 'request-photos', true)
on conflict (id) do nothing;

create policy "App can upload request photos" on storage.objects
  for insert to anon with check (bucket_id = 'request-photos');

create policy "App can see request photos" on storage.objects
  for select to anon using (bucket_id = 'request-photos');

create policy "App can replace request photos" on storage.objects
  for update to anon using (bucket_id = 'request-photos');

-- 4. Sample requests (the same ones the app shows before it connects) -----------
insert into public.requests
  (id, mine, service, description, address, latitude, longitude, date, time, status, technician_id, technician_name, customer_name, estimate, reviewed)
values
  ('q1', true,  'Plumbing',         'Kitchen sink pipe is leaking under the cabinet.',              '12 Abbas El Akkad St, Nasr City',   30.0561, 31.3301, 'Tomorrow',   '10:00 AM', 'accepted',    '1', 'Mahmoud Hassan', 'Abdelrahman',   '{"price":350,"hours":2,"decision":"waiting"}',  false),
  ('q2', true,  'Electrical',       'Two sockets in the living room stopped working.',              '5 Ahmed Fakhry St, Nasr City',      30.0561, 31.3301, 'Today',      '4:00 PM',  'in_progress', '2', 'Karim Adel',     'Abdelrahman',   '{"price":280,"hours":1,"decision":"approved"}', false),
  ('q3', true,  'Air conditioning', 'AC is not cooling and makes a noise.',                         'Office 4, Tagamoa 5, New Cairo',    null,    null,    'Mon 12 Oct', '1:00 PM',  'completed',   '3', 'Omar Fathy',     'Abdelrahman',   '{"price":450,"hours":2,"decision":"approved"}', false),
  ('q4', true,  'Plumbing',         'Bathroom tap keeps dripping.',                                 '12 Abbas El Akkad St, Nasr City',   30.0561, 31.3301, 'Wed 7 Oct',  '9:00 AM',  'completed',   '1', 'Mahmoud Hassan', 'Abdelrahman',   '{"price":150,"hours":1,"decision":"approved"}', true),
  ('t1', false, 'Plumbing',         'Water heater is leaking from the bottom and the floor is wet.', '8 Mostafa El Nahas St, Nasr City',  null,    null,    'Today',      '6:00 PM',  'pending',     '1', 'Mahmoud Hassan', 'Laila Mostafa', null,                                            false),
  ('t2', false, 'Plumbing',         'Blocked drain in the shop bathroom.',                          'Shop 14, Makram Ebeid, Nasr City',  null,    null,    'Tomorrow',   '11:00 AM', 'pending',     '1', 'Mahmoud Hassan', 'Sherif Adly',   null,                                            false),
  ('t3', false, 'Plumbing',         'Install a new kitchen mixer tap.',                             '21 Tayaran St, Nasr City',          null,    null,    'Today',      '1:00 PM',  'accepted',    '1', 'Mahmoud Hassan', 'Rania Fouad',   '{"price":200,"hours":1,"decision":"approved"}', false)
on conflict (id) do nothing;
