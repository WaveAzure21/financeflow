-- Add avatar_url column to user_preferences
-- Run this in Supabase SQL Editor after the initial setup

ALTER TABLE public.user_preferences 
ADD COLUMN IF NOT EXISTS avatar_url TEXT;

COMMENT ON COLUMN public.user_preferences.avatar_url IS 'Base64 encoded user profile picture';
