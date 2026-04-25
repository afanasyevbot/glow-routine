-- Migration: admin_lookup_user_by_email
--
-- Gating mechanism:
--   The function is SECURITY DEFINER so it can read auth.users, but it
--   gates execution at runtime by comparing the calling user's email against
--   the comma-separated list stored in the Postgres setting app.admin_emails
--   (set via `alter database postgres set app.admin_emails = '...'`).
--   Only the `authenticated` role is granted EXECUTE; public/anon are revoked.
--   This means even a valid JWT holder cannot enumerate emails unless their
--   address appears in app.admin_emails.

create or replace function public.admin_lookup_user_by_email(p_email text)
returns table (id uuid, email text)
language plpgsql security definer set search_path = public, auth
as $$
declare
  caller_email text;
  allowed text[];
begin
  select email into caller_email from auth.users where id = auth.uid();
  allowed := string_to_array(coalesce(current_setting('app.admin_emails', true), ''), ',');
  if caller_email is null or not (lower(caller_email) = any (select lower(trim(unnest(allowed))))) then
    raise exception 'forbidden';
  end if;
  return query select u.id, u.email::text from auth.users u where lower(u.email) = lower(p_email);
end
$$;

revoke execute on function public.admin_lookup_user_by_email(text) from public, anon;
grant execute on function public.admin_lookup_user_by_email(text) to authenticated;

-- Set the list of admin emails for the runtime gate.
-- Note: alter database settings take effect on new connections; existing
-- pooled connections may not see the change until they reconnect.
alter database postgres set app.admin_emails = 'afanasyev27@live.com';
