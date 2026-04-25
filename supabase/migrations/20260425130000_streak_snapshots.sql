create table public.streak_snapshots (
  user_id     uuid not null references public.profiles (id) on delete cascade,
  computed_on date not null,
  streak      int  not null,
  expected_total int not null,
  active_days int not null,
  created_at  timestamptz not null default now(),
  primary key (user_id, computed_on)
);

comment on table public.streak_snapshots is
  'Nightly snapshot of each user''s computed streak. Used to detect regressions.';

alter table public.streak_snapshots enable row level security;

create policy "service role full access"
  on public.streak_snapshots for all
  using (auth.role() = 'service_role')
  with check (auth.role() = 'service_role');
