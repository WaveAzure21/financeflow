-- Fix for user_preferences duplicate key error
-- File: supabase/migrations/005_fix_user_preferences.sql

-- Drop the existing unique constraint if it causes issues
-- and recreate it properly

-- First, check if there are any duplicate rows and clean them up
DELETE FROM public.user_preferences a
USING public.user_preferences b
WHERE a.id < b.id 
  AND a.user_id = b.user_id;

-- Ensure the unique constraint exists and is named correctly
DO $$
BEGIN
  -- Drop old constraint if it exists
  IF EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'user_preferences_user_id_key'
  ) THEN
    ALTER TABLE public.user_preferences 
    DROP CONSTRAINT user_preferences_user_id_key;
  END IF;

  -- Add the constraint back with correct name
  ALTER TABLE public.user_preferences 
  ADD CONSTRAINT user_preferences_user_id_key UNIQUE (user_id);
  
EXCEPTION
  WHEN duplicate_table THEN NULL;
  WHEN others THEN NULL;
END $$;

-- Add index for better performance
CREATE INDEX IF NOT EXISTS idx_user_preferences_user_id 
ON public.user_preferences(user_id);

-- Comment
COMMENT ON CONSTRAINT user_preferences_user_id_key 
ON public.user_preferences IS 'Ensures one preference row per user';
