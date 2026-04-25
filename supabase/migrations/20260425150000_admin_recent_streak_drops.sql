-- Migration: admin_recent_streak_drops
--
-- Returns users whose computed streak dropped by 2+ days between yesterday's
-- and today's snapshot. Same allowlist gating as admin_lookup_user_by_email.

create or replace function public.admin_recent_streak_drops()
returns table (user_id uuid, email text, streak_today int, streak_yesterday int, drop int)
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
  return query
    with today as (
      select s.user_id, s.streak from public.streak_snapshots s
      where s.computed_on = (current_date at time zone 'utc')::date
    ),
    yest as (
      select s.user_id, s.streak from public.streak_snapshots s
      where s.computed_on = ((current_date at time zone 'utc')::date - 1)
    )
    select t.user_id, u.email::text, t.streak, y.streak, (y.streak - t.streak)
    from today t
    join yest y on y.user_id = t.user_id
    join auth.users u on u.id = t.user_id
    where (y.streak - t.streak) >= 2
    order by (y.streak - t.streak) desc
    limit 50;
end
$$;

revoke execute on function public.admin_recent_streak_drops() from public, anon;
grant execute on function public.admin_recent_streak_drops() to authenticated;
