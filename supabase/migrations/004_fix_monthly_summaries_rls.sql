-- Fix for monthly_summaries RLS issue
-- File: supabase/migrations/004_fix_monthly_summaries_rls.sql
-- Run this in Supabase SQL Editor

-- Add policies to allow the trigger function to insert/update monthly_summaries
-- These policies ensure users can only modify their own summaries through the trigger

-- Policy: Allow users to insert their own monthly summaries (via trigger)
CREATE POLICY "Users can insert own monthly summaries"
  ON public.monthly_summaries
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Allow users to update their own monthly summaries (via trigger)
CREATE POLICY "Users can update own monthly summaries"
  ON public.monthly_summaries
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Alternative solution: Make the function run with elevated privileges
-- This is more secure as users won't directly interact with monthly_summaries
DROP FUNCTION IF EXISTS recalculate_monthly_summary(UUID, INTEGER, INTEGER);

CREATE OR REPLACE FUNCTION recalculate_monthly_summary(
  p_user_id UUID,
  p_year INTEGER,
  p_month INTEGER
)
RETURNS void 
LANGUAGE plpgsql
SECURITY DEFINER  -- This makes the function run with the owner's permissions
SET search_path = public
AS $$
DECLARE
  v_total_income DECIMAL(12, 2);
  v_total_expenses DECIMAL(12, 2);
BEGIN
  -- Calculate totals from transactions
  SELECT 
    COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0),
    COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0)
  INTO v_total_income, v_total_expenses
  FROM public.transactions
  WHERE user_id = p_user_id
    AND EXTRACT(YEAR FROM date) = p_year
    AND EXTRACT(MONTH FROM date) = p_month;

  -- Insert or update summary
  INSERT INTO public.monthly_summaries (
    user_id, year, month, total_income, total_expenses, net_savings
  )
  VALUES (
    p_user_id, p_year, p_month, v_total_income, v_total_expenses, 
    v_total_income - v_total_expenses
  )
  ON CONFLICT (user_id, year, month)
  DO UPDATE SET
    total_income = v_total_income,
    total_expenses = v_total_expenses,
    net_savings = v_total_income - v_total_expenses,
    updated_at = NOW();
END;
$$;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION recalculate_monthly_summary(UUID, INTEGER, INTEGER) TO authenticated;

-- Comment
COMMENT ON FUNCTION recalculate_monthly_summary IS 'Recalculates monthly summary with SECURITY DEFINER to bypass RLS';
