-- ============================================================
-- Glow Routine — Initial Migration
-- ============================================================

-- -----------------------------------------------
-- 1. profiles (extends auth.users)
-- -----------------------------------------------
create table public.profiles (
  id            uuid primary key references auth.users on delete cascade,
  display_name  text,
  avatar_url    text,
  skin_type     text check (skin_type in ('oily','dry','combination','sensitive','normal')),
  skin_concerns text[] default '{}',
  tier          text not null default 'free' check (tier in ('free','premium')),
  timezone      text not null default 'UTC',
  onboarding_complete boolean not null default false,
  reminder_am_enabled boolean not null default false,
  reminder_am_time    time not null default '08:00',
  reminder_pm_enabled boolean not null default false,
  reminder_pm_time    time not null default '20:00',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

comment on table public.profiles is 'User profiles extending Supabase Auth.';

-- updated_at trigger
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.handle_updated_at();

-- Auto-create profile on new auth.users row
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'display_name', ''));
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- -----------------------------------------------
-- 2. routine_items
-- -----------------------------------------------
create table public.routine_items (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  category    text not null check (category in ('cleanser','toner','serum','treatment','moisturizer','spf','vitamin','other')),
  tab         text not null check (tab in ('am','pm','supp-am','supp-pm')),
  dose        text,
  note        text,
  step_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create index routine_items_user_tab_order_idx
  on public.routine_items (user_id, tab, step_order)
  where is_active = true;

-- -----------------------------------------------
-- 3. check_ins
-- -----------------------------------------------
create table public.check_ins (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  routine_item_id uuid not null references public.routine_items (id) on delete cascade,
  date            date not null,
  completed       boolean not null default false,
  completed_at    timestamptz
);

alter table public.check_ins
  add constraint check_ins_item_date_uq unique (routine_item_id, date);

create index check_ins_user_date_idx on public.check_ins (user_id, date);

-- -----------------------------------------------
-- 4. daily_summaries
-- -----------------------------------------------
create table public.daily_summaries (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles (id) on delete cascade,
  date            date not null,
  total_items     int not null default 0,
  completed_items int not null default 0,
  completion_pct  numeric(5,2) not null default 0 check (completion_pct between 0 and 100),
  is_perfect_day  boolean not null default false
);

alter table public.daily_summaries
  add constraint daily_summaries_user_date_uq unique (user_id, date);

create index daily_summaries_user_date_idx on public.daily_summaries (user_id, date desc);

-- -----------------------------------------------
-- 5. journal_entries
-- -----------------------------------------------
create table public.journal_entries (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  photo_path text,
  date       date not null,
  tags       text[] default '{}',
  note       text,
  created_at timestamptz not null default now()
);

create index journal_entries_user_date_idx on public.journal_entries (user_id, date desc);

-- -----------------------------------------------
-- 6. product_clicks (v2 — empty for now)
-- -----------------------------------------------
create table public.product_clicks (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  product_name  text not null,
  affiliate_url text not null,
  clicked_at    timestamptz not null default now()
);

-- -----------------------------------------------
-- 7. feature_flags (v2 — empty for now)
-- -----------------------------------------------
create table public.feature_flags (
  flag_name    text primary key,
  enabled      boolean not null default false,
  tier_required text not null default 'free' check (tier_required in ('free','premium'))
);

-- ============================================================
-- Row Level Security
-- ============================================================
alter table public.profiles        enable row level security;
alter table public.routine_items   enable row level security;
alter table public.check_ins       enable row level security;
alter table public.daily_summaries enable row level security;
alter table public.journal_entries enable row level security;
alter table public.product_clicks  enable row level security;
alter table public.feature_flags   enable row level security;

-- profiles
create policy "Users can view own profile"
  on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile"
  on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile"
  on public.profiles for insert with check (auth.uid() = id);
create policy "Users can delete own profile"
  on public.profiles for delete using (auth.uid() = id);

-- routine_items
create policy "Users can view own routine items"
  on public.routine_items for select using (auth.uid() = user_id);
create policy "Users can insert own routine items"
  on public.routine_items for insert with check (auth.uid() = user_id);
create policy "Users can update own routine items"
  on public.routine_items for update using (auth.uid() = user_id);
create policy "Users can delete own routine items"
  on public.routine_items for delete using (auth.uid() = user_id);

-- check_ins
create policy "Users can view own check-ins"
  on public.check_ins for select using (auth.uid() = user_id);
create policy "Users can insert own check-ins"
  on public.check_ins for insert with check (auth.uid() = user_id);
create policy "Users can update own check-ins"
  on public.check_ins for update using (auth.uid() = user_id);
create policy "Users can delete own check-ins"
  on public.check_ins for delete using (auth.uid() = user_id);

-- daily_summaries
create policy "Users can view own summaries"
  on public.daily_summaries for select using (auth.uid() = user_id);
create policy "Users can insert own summaries"
  on public.daily_summaries for insert with check (auth.uid() = user_id);
create policy "Users can update own summaries"
  on public.daily_summaries for update using (auth.uid() = user_id);
create policy "Users can delete own summaries"
  on public.daily_summaries for delete using (auth.uid() = user_id);

-- journal_entries
create policy "Users can view own journal entries"
  on public.journal_entries for select using (auth.uid() = user_id);
create policy "Users can insert own journal entries"
  on public.journal_entries for insert with check (auth.uid() = user_id);
create policy "Users can update own journal entries"
  on public.journal_entries for update using (auth.uid() = user_id);
create policy "Users can delete own journal entries"
  on public.journal_entries for delete using (auth.uid() = user_id);

-- product_clicks
create policy "Users can view own clicks"
  on public.product_clicks for select using (auth.uid() = user_id);
create policy "Users can insert own clicks"
  on public.product_clicks for insert with check (auth.uid() = user_id);

-- feature_flags (read-only for all authenticated users)
create policy "Authenticated users can view feature flags"
  on public.feature_flags for select using (auth.role() = 'authenticated');

-- ============================================================
-- Storage — selfies bucket
-- ============================================================
insert into storage.buckets (id, name, public)
values ('selfies', 'selfies', false);

-- Users can upload to their own folder
create policy "Users can upload selfies"
  on storage.objects for insert
  with check (
    bucket_id = 'selfies'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Users can view their own selfies
create policy "Users can view own selfies"
  on storage.objects for select
  using (
    bucket_id = 'selfies'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Users can update (replace) their own selfies
create policy "Users can update own selfies"
  on storage.objects for update
  using (
    bucket_id = 'selfies'
    and auth.uid()::text = (storage.foldername(name))[1]
  );

-- Users can delete their own selfies
create policy "Users can delete own selfies"
  on storage.objects for delete
  using (
    bucket_id = 'selfies'
    and auth.uid()::text = (storage.foldername(name))[1]
  );
