-- -----------------------------------------------
-- skincare_notes — free-text skincare journal notes
-- -----------------------------------------------
create table public.skincare_notes (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  content    text not null check (char_length(content) between 1 and 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index skincare_notes_user_created_idx on public.skincare_notes (user_id, created_at desc);

create trigger skincare_notes_updated_at
  before update on public.skincare_notes
  for each row execute function public.handle_updated_at();

alter table public.skincare_notes enable row level security;

create policy "Users can view own skincare notes"
  on public.skincare_notes for select using (auth.uid() = user_id);
create policy "Users can insert own skincare notes"
  on public.skincare_notes for insert with check (auth.uid() = user_id);
create policy "Users can update own skincare notes"
  on public.skincare_notes for update using (auth.uid() = user_id);
create policy "Users can delete own skincare notes"
  on public.skincare_notes for delete using (auth.uid() = user_id);
