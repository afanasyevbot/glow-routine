-- Add date column to skincare_notes so notes can be pinned to a specific day
ALTER TABLE public.skincare_notes
  ADD COLUMN IF NOT EXISTS date date NOT NULL DEFAULT CURRENT_DATE;

CREATE INDEX IF NOT EXISTS skincare_notes_user_date_idx
  ON public.skincare_notes (user_id, date DESC, created_at DESC);
