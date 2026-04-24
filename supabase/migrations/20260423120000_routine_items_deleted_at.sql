-- Add deleted_at to routine_items so streak logic can reconstruct the
-- expected item set for any historical date without being fooled by
-- items that were added or removed later.
--
-- Backfill: any currently-inactive item is treated as deleted now, which
-- is accurate enough for streak purposes (it at least won't be counted
-- as expected for future days).

alter table public.routine_items
  add column if not exists deleted_at timestamptz;

update public.routine_items
  set deleted_at = now()
  where is_active = false and deleted_at is null;

create index if not exists routine_items_user_lifecycle_idx
  on public.routine_items (user_id, created_at, deleted_at);
