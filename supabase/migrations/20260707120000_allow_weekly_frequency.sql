-- Add "weekly" as a valid frequency option alongside daily / every_other_day.

alter table public.routine_items
  drop constraint if exists routine_items_frequency_check;

alter table public.routine_items
  add constraint routine_items_frequency_check
  check (frequency in ('daily', 'every_other_day', 'weekly'));

create or replace function public.recompute_daily_summary(
  p_user_id uuid,
  p_date date
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_total int;
  v_completed int;
  v_pct int;
begin
  with expected as (
    select ri.id
    from public.routine_items ri
    where ri.user_id = p_user_id
      and ri.is_active = true
      and ri.deleted_at is null
      and (
        (ri.frequency is distinct from 'every_other_day' and ri.frequency is distinct from 'weekly')
        or (ri.frequency = 'every_other_day' and extract(doy from p_date)::int % 2 = 0)
        or (ri.frequency = 'weekly' and extract(doy from p_date)::int % 7 = 0)
      )
  )
  select
    (select count(*)::int from expected),
    (select count(*)::int from expected e
       join public.check_ins ci
         on ci.routine_item_id = e.id
        and ci.date = p_date
        and ci.completed = true)
  into v_total, v_completed;

  v_pct := case when v_total > 0
                then round((v_completed::numeric / v_total) * 100)::int
                else 0 end;

  insert into public.daily_summaries
    (user_id, date, total_items, completed_items, completion_pct, is_perfect_day)
  values
    (p_user_id, p_date, v_total, v_completed, v_pct,
     v_total > 0 and v_completed = v_total)
  on conflict (user_id, date) do update set
    total_items     = excluded.total_items,
    completed_items = excluded.completed_items,
    completion_pct  = excluded.completion_pct,
    is_perfect_day  = excluded.is_perfect_day;
end;
$$;

-- One-time backfill: recompute every (user, date) that currently has check-ins,
-- so historical daily_summaries reflect the updated weekly-aware logic.
do $$
declare
  r record;
begin
  for r in
    select distinct user_id, date from public.check_ins
  loop
    perform public.recompute_daily_summary(r.user_id, r.date);
  end loop;
end $$;
