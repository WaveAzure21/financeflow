-- Migration: Add month and year columns to budgets table
-- File: supabase/migrations/006_monthly_budgets.sql

-- Add month and year columns
ALTER TABLE public.budgets 
ADD COLUMN IF NOT EXISTS month INTEGER NOT NULL DEFAULT EXTRACT(MONTH FROM CURRENT_DATE),
ADD COLUMN IF NOT EXISTS year INTEGER NOT NULL DEFAULT EXTRACT(YEAR FROM CURRENT_DATE);

-- Drop the old unique constraint (user_id, category)
ALTER TABLE public.budgets 
DROP CONSTRAINT IF EXISTS budgets_user_id_category_key;

-- Add new unique constraint including month and year
ALTER TABLE public.budgets 
ADD CONSTRAINT budgets_user_id_category_month_year_key 
UNIQUE (user_id, category, month, year);

-- Create index for faster queries
CREATE INDEX IF NOT EXISTS idx_budgets_user_month_year 
ON public.budgets(user_id, year, month);

-- Add comment
COMMENT ON COLUMN public.budgets.month IS 'Budget month (1-12)';
COMMENT ON COLUMN public.budgets.year IS 'Budget year';

-- Update existing budgets to use current month/year
UPDATE public.budgets 
SET 
  month = EXTRACT(MONTH FROM CURRENT_DATE),
  year = EXTRACT(YEAR FROM CURRENT_DATE)
WHERE month IS NULL OR year IS NULL;
