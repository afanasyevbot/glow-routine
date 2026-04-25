-- Prevent two active routine items with the same case-insensitive name in
-- the same tab for one user. Soft-deleted rows are exempt so a user can
-- re-add an item they previously removed.
create unique index routine_items_user_name_tab_active_uniq
  on public.routine_items (user_id, lower(name), tab)
  where deleted_at is null;
