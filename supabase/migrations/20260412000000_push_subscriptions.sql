-- Push notification subscriptions
create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users on delete cascade,
  endpoint    text not null,
  keys_p256dh text not null default '',
  keys_auth   text not null default '',
  created_at  timestamptz not null default now(),
  unique (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

create policy "Users can manage own subscriptions"
  on public.push_subscriptions for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Allow service role full access for cron-based sending
create policy "Service role full access"
  on public.push_subscriptions for all
  using (auth.role() = 'service_role');
