-- Track non-definitive push delivery failures (timeouts, 5xx, network)
-- so subscriptions that quietly stop working get pruned instead of
-- accumulating forever. 410/404 are still deleted on first sight.

alter table public.push_subscriptions
  add column if not exists consecutive_failures int not null default 0,
  add column if not exists last_failed_at timestamptz;
