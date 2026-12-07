-- 06_admin_reports.sql  (Member: Ebrahim, task E12, UC-19)
-- The administrator reads the requests a customer reported, writes an outcome and closes the report.
-- Run after 02_secure_requests.sql. An admin account is made by hand: sign up in the app,
-- then set profiles.role = 'admin' for that user in the Table Editor (users can never change role).

-- 1. The outcome of a report. null = still open; a text = closed with this outcome.
alter table public.requests
  add column dispute_outcome text
  check (dispute_outcome is null or char_length(dispute_outcome) between 10 and 500);

-- 2. Is the signed-in user an admin?
--    security definer: it reads profiles without the profiles RLS (which would hide other rows).
create function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- 3. The admin reads and updates only the reported requests.
--    (Policies add up: customers and technicians keep their own policies from 02_secure_requests.sql.)
create policy "Admin reads reported requests"
  on public.requests for select to authenticated
  using (disputed and (select public.is_admin()));

create policy "Admin closes reported requests"
  on public.requests for update to authenticated
  using (disputed and (select public.is_admin()))
  with check (disputed and (select public.is_admin()));

-- 4. Only an admin may write the outcome: a customer or technician cannot close their own report.
create function public.guard_dispute_outcome()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (tg_op = 'INSERT' and new.dispute_outcome is not null)
     or (tg_op = 'UPDATE' and new.dispute_outcome is distinct from old.dispute_outcome) then
    if not public.is_admin() then
      raise exception 'Only an administrator can close a report.' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

revoke execute on function public.guard_dispute_outcome() from public, anon, authenticated;

create trigger requests_guard_dispute_outcome
  before insert or update on public.requests
  for each row execute function public.guard_dispute_outcome();
