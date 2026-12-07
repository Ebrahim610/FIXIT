-- 02_secure_requests.sql  (Member A: Abdelrahman, task A3 step 1)
-- Before: the requests table and the photo bucket allowed only the anon role (anyone with the app key),
-- so signed-in users could not read or save requests.
-- After: only signed-in users, and each request is visible only to its customer and its technician.

-- 1. Remove the old sample rows: they have fake technician ids ("1", "2", "3") and no owner.
delete from public.requests;

-- 2. Every request belongs to the customer who created it.
--    The app does not send this column: Postgres fills it with the signed-in user's id.
alter table public.requests
  add column customer_id uuid not null default auth.uid()
  references public.profiles (id) on delete cascade;

create index requests_customer_id_idx on public.requests (customer_id);
create index requests_technician_id_idx on public.requests (technician_id);

-- 3. Replace the anon rules with rules for signed-in users.
drop policy "App can read requests" on public.requests;
drop policy "App can add requests" on public.requests;
drop policy "App can update requests" on public.requests;
revoke all on public.requests from anon;

create policy "Customer or assigned technician reads request"
  on public.requests for select to authenticated
  using (
    customer_id = (select auth.uid())
    or technician_id = (select auth.uid())::text
  );

create policy "Customer creates own request"
  on public.requests for insert to authenticated
  with check (customer_id = (select auth.uid()));

create policy "Customer or assigned technician updates request"
  on public.requests for update to authenticated
  using (
    customer_id = (select auth.uid())
    or technician_id = (select auth.uid())::text
  )
  with check (
    customer_id = (select auth.uid())
    or technician_id = (select auth.uid())::text
  );

-- 4. Photos: only signed-in users can upload or replace them.
--    (The bucket is still public for viewing; making it private with signed URLs is A3 step 2.)
drop policy "App can upload request photos" on storage.objects;
drop policy "App can replace request photos" on storage.objects;
drop policy "App can see request photos" on storage.objects;

create policy "Signed-in users upload request photos"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'request-photos');

create policy "Signed-in users replace request photos"
  on storage.objects for update to authenticated
  using (bucket_id = 'request-photos')
  with check (bucket_id = 'request-photos');

create policy "Signed-in users see request photos"
  on storage.objects for select to authenticated
  using (bucket_id = 'request-photos');
