-- A3 step 2: request photos are private.
-- Only the customer who made a request and the technician it was sent to can see its photos.
-- The app shows them through signed links that stop working after one hour.
-- Photos are saved as "<request id>/<number>.jpg", so the first folder is the request id.

update storage.buckets set public = false where id = 'request-photos';

drop policy if exists "Signed-in users see request photos" on storage.objects;
drop policy if exists "Signed-in users upload request photos" on storage.objects;
drop policy if exists "Signed-in users replace request photos" on storage.objects;

-- See a photo: you uploaded it, or you are the customer or technician of its request.
create policy "Request people see request photos" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'request-photos'
    and (
      owner_id = (select auth.uid())::text
      or exists (
        select 1 from public.requests r
        where r.id = (storage.foldername(name))[1]
          and (r.customer_id = (select auth.uid()) or r.technician_id = (select auth.uid())::text)
      )
    )
  );

-- Upload: any signed-in user, but only into a request folder that is not someone else's request.
create policy "Customers upload request photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'request-photos'
    and not exists (
      select 1 from public.requests r
      where r.id = (storage.foldername(name))[1]
        and r.customer_id <> (select auth.uid())
    )
  );

-- Replace (upload again after a failed try): only your own photo.
create policy "Owners replace request photos" on storage.objects
  for update to authenticated
  using (bucket_id = 'request-photos' and owner_id = (select auth.uid())::text)
  with check (bucket_id = 'request-photos' and owner_id = (select auth.uid())::text);
