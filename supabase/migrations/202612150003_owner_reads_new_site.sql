-- Fix: new websites couldn't be saved.
--
-- The app saves a website and reads its id back in the same statement. The
-- read rule from 202612150001_accounts.sql asks role_in(id), which looks the
-- website up in the table; inside that same statement the new row isn't
-- visible to it yet, so the read back was refused and the whole save failed
-- with "new row violates row-level security policy". The owner check now reads
-- the row's own owner_id first, which works for a row being added.
drop policy team_read on public.seofonic_workspaces;
create policy team_read on public.seofonic_workspaces for select to authenticated
using (owner_id = (select auth.uid()) or seofonic_private.role_in(id) is not null);
