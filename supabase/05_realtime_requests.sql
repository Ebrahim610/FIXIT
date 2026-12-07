-- 05_realtime_requests.sql  (Member: Ebrahim, task E6)
-- Turn on Realtime for requests (Lab 06 Part 5), so a change made on one phone shows on the other at once.
-- Run after 02_secure_requests.sql. Realtime keeps Row Level Security: each phone hears only
-- the requests it may read (its own as a customer, or the ones assigned to it as a technician).
alter publication supabase_realtime add table public.requests;
