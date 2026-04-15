-- ============================================================
-- product_clicks: add missing UPDATE/DELETE policies
--
-- The initial migration only created SELECT + INSERT policies, so neither
-- the user nor the app can ever clean up click history. Deny-by-default
-- meant no data exposure, but the table was permanently append-only.
-- ============================================================

create policy "Users can update own clicks"
  on public.product_clicks for update using (auth.uid() = user_id);

create policy "Users can delete own clicks"
  on public.product_clicks for delete using (auth.uid() = user_id);
