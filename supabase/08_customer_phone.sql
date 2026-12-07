-- 08_customer_phone.sql  (Member: Ebrahim, bonus: call the customer from Job details)
-- The technician of a job can read the customer's phone number, but only while the job is
-- not finished. Customer profiles stay hidden from technicians (01_profiles.sql), so this
-- security definer function answers with the one number and nothing else.
-- Run after 01_profiles.sql and 02_secure_requests.sql.

create function public.customer_phone(request_id text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select p.phone
  from public.requests r
  join public.profiles p on p.id = r.customer_id
  where r.id = request_id
    and r.technician_id = (select auth.uid())::text
    and r.status in ('pending', 'accepted', 'on_the_way', 'in_progress');
$$;

revoke execute on function public.customer_phone(text) from public, anon;
grant execute on function public.customer_phone(text) to authenticated;
