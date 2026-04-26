-- Make daily_summaries a derived view of check_ins + routine_items.
-- Eliminates client-side dual-write race between useCheckIns and offline/sync
-- by moving summary computation to a trigger on check_ins.

-- Defensive: frequency column was added out-of-band (no prior migration).
alter table public.routine_items
  add column if not exists frequency text not null default 'daily'
  check (frequency in ('daily', 'every_other_day'));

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
        ri.frequency is distinct from 'every_other_day'
        or (extract(doy from p_date)::int % 2 = 0)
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

create or replace function public.check_ins_recompute_summary_tg()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'DELETE') then
    perform public.recompute_daily_summary(old.user_id, old.date);
    return old;
  end if;
  perform public.recompute_daily_summary(new.user_id, new.date);
  return new;
end;
$$;

drop trigger if exists check_ins_recompute_summary on public.check_ins;
create trigger check_ins_recompute_summary
  after insert or update or delete on public.check_ins
  for each row execute function public.check_ins_recompute_summary_tg();

-- One-time backfill: recompute every (user, date) that currently has check-ins,
-- so historical daily_summaries reflect the trigger's authoritative logic.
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
