-- 07_fix_photo_upload.sql  (Member: Ebrahim, found by the end-to-end test)
-- Fixes the upload rule of 04_private_photos.sql.
-- Problem: the rule checked "the folder is not someone else's request" with a query that runs under
-- the uploader's own RLS. Another customer cannot see that request, so the query found nothing
-- and the upload was allowed into a stranger's request folder.
-- Fix: ask a security definer function, which sees every request but only answers true or false.

create function public.is_other_customers_request(request_id text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.requests r
    where r.id = request_id
      and r.customer_id <> (select auth.uid())
  );
$$;

revoke execute on function public.is_other_customers_request(text) from public, anon;
grant execute on function public.is_other_customers_request(text) to authenticated;

drop policy "Customers upload request photos" on storage.objects;

-- Upload: only into a new request folder (photos are uploaded before the request is saved)
-- or into the folder of your own request.
create policy "Customers upload request photos" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'request-photos'
    and not public.is_other_customers_request((storage.foldername(name))[1])
  );
