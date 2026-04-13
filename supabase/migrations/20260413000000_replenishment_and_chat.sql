-- ============================================================
-- Smart Replenishment: add tracking columns to routine_items
-- ============================================================

ALTER TABLE routine_items
  ADD COLUMN IF NOT EXISTS started_at        date,
  ADD COLUMN IF NOT EXISTS bottle_size_ml    int,
  ADD COLUMN IF NOT EXISTS estimated_days    int,
  ADD COLUMN IF NOT EXISTS purchase_url      text;

-- estimated_days defaults by category (overridable by user)
-- cleanser: 60, toner: 60, serum: 60, moisturizer: 60,
-- spf: 30, treatment: 90, vitamin: 30, other: 60
COMMENT ON COLUMN routine_items.started_at     IS 'Date the user opened / started this product';
COMMENT ON COLUMN routine_items.bottle_size_ml IS 'Optional: size in ml for better run-out estimation';
COMMENT ON COLUMN routine_items.estimated_days IS 'Override: expected days of use (calculated if null)';
COMMENT ON COLUMN routine_items.purchase_url   IS 'Affiliate or direct reorder link';

-- ============================================================
-- AI Chat: store conversation history per user
-- ============================================================

CREATE TABLE IF NOT EXISTS ai_chat_messages (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     uuid        NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  session_id  uuid        NOT NULL DEFAULT gen_random_uuid(),
  role        text        NOT NULL CHECK (role IN ('user', 'assistant')),
  content     text        NOT NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_chat_messages_user_created
  ON ai_chat_messages (user_id, created_at DESC);

ALTER TABLE ai_chat_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users manage own chat messages"
  ON ai_chat_messages FOR ALL
  USING  (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);
