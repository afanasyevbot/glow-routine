-- Migration: admin_lookup_user_by_email
--
-- Gating mechanism:
--   SECURITY DEFINER lets the function read auth.users. It gates execution by
--   checking the calling user's email against a hardcoded allowlist baked
--   into the function body. Only the `authenticated` role is granted EXECUTE.
--   To add an admin: edit the `allowed` array below and re-apply the migration.
--   The Next.js page applies the same check via the ADMIN_EMAILS env var.

create or replace function public.admin_lookup_user_by_email(p_email text)
returns table (id uuid, email text)
language plpgsql security definer set search_path = public, auth
as $$
declare
  caller_email text;
  allowed text[] := array['afanasyev27@live.com'];
begin
  select email into caller_email from auth.users where id = auth.uid();
  if caller_email is null or not (lower(caller_email) = any (select lower(unnest(allowed)))) then
    raise exception 'forbidden';
  end if;
  return query select u.id, u.email::text from auth.users u where lower(u.email) = lower(p_email);
end
$$;

revoke execute on function public.admin_lookup_user_by_email(text) from public, anon;
grant execute on function public.admin_lookup_user_by_email(text) to authenticated;
