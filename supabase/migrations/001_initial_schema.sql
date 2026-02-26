-- Initial Schema Migration
-- File: supabase/migrations/001_initial_schema.sql

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLES
-- ============================================

-- Transactions Table
-- Stores all user financial transactions
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type VARCHAR(10) NOT NULL CHECK (type IN ('income', 'expense')),
  category VARCHAR(50) NOT NULL,
  amount DECIMAL(12, 2) NOT NULL CHECK (amount > 0),
  description TEXT,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX idx_transactions_user_id ON public.transactions(user_id);
CREATE INDEX idx_transactions_date ON public.transactions(date DESC);
CREATE INDEX idx_transactions_user_date ON public.transactions(user_id, date DESC);
CREATE INDEX idx_transactions_category ON public.transactions(category);

-- Budgets Table
-- Stores monthly budget limits per category for each user
CREATE TABLE public.budgets (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  monthly_limit DECIMAL(12, 2) NOT NULL CHECK (monthly_limit >= 0),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- Ensure one budget per category per user
  UNIQUE(user_id, category)
);

CREATE INDEX idx_budgets_user_id ON public.budgets(user_id);

-- Monthly Summaries Table (Materialized View Alternative)
-- Stores pre-calculated monthly statistics for performance
CREATE TABLE public.monthly_summaries (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  year INTEGER NOT NULL,
  month INTEGER NOT NULL CHECK (month BETWEEN 1 AND 12),
  total_income DECIMAL(12, 2) NOT NULL DEFAULT 0,
  total_expenses DECIMAL(12, 2) NOT NULL DEFAULT 0,
  net_savings DECIMAL(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- Ensure one summary per month per user
  UNIQUE(user_id, year, month)
);

CREATE INDEX idx_monthly_summaries_user_id ON public.monthly_summaries(user_id);
CREATE INDEX idx_monthly_summaries_user_date ON public.monthly_summaries(user_id, year DESC, month DESC);

-- User Preferences Table
-- Store user-specific settings and preferences
CREATE TABLE public.user_preferences (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
  currency VARCHAR(3) DEFAULT 'USD',
  default_categories TEXT[] DEFAULT ARRAY[
    'Housing', 'Transportation', 'Food', 'Utilities',
    'Healthcare', 'Entertainment', 'Shopping', 'Other'
  ],
  theme VARCHAR(10) DEFAULT 'light' CHECK (theme IN ('light', 'dark')),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- FUNCTIONS
-- ============================================

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_transactions_updated_at
  BEFORE UPDATE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_budgets_updated_at
  BEFORE UPDATE ON public.budgets
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_monthly_summaries_updated_at
  BEFORE UPDATE ON public.monthly_summaries
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Function to recalculate monthly summary
CREATE OR REPLACE FUNCTION recalculate_monthly_summary(
  p_user_id UUID,
  p_year INTEGER,
  p_month INTEGER
)
RETURNS void AS $$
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
$$ LANGUAGE plpgsql;

-- Trigger to update monthly summary when transaction changes
CREATE OR REPLACE FUNCTION update_monthly_summary_on_transaction()
RETURNS TRIGGER AS $$
BEGIN
  -- Handle INSERT and UPDATE
  IF (TG_OP = 'INSERT' OR TG_OP = 'UPDATE') THEN
    PERFORM recalculate_monthly_summary(
      NEW.user_id,
      EXTRACT(YEAR FROM NEW.date)::INTEGER,
      EXTRACT(MONTH FROM NEW.date)::INTEGER
    );
    
    -- If date changed in UPDATE, recalculate old month too
    IF (TG_OP = 'UPDATE' AND OLD.date != NEW.date) THEN
      PERFORM recalculate_monthly_summary(
        OLD.user_id,
        EXTRACT(YEAR FROM OLD.date)::INTEGER,
        EXTRACT(MONTH FROM OLD.date)::INTEGER
      );
    END IF;
  END IF;

  -- Handle DELETE
  IF (TG_OP = 'DELETE') THEN
    PERFORM recalculate_monthly_summary(
      OLD.user_id,
      EXTRACT(YEAR FROM OLD.date)::INTEGER,
      EXTRACT(MONTH FROM OLD.date)::INTEGER
    );
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_monthly_summary
  AFTER INSERT OR UPDATE OR DELETE ON public.transactions
  FOR EACH ROW
  EXECUTE FUNCTION update_monthly_summary_on_transaction();

-- ============================================
-- VIEWS
-- ============================================

-- View for current month spending by category
CREATE OR REPLACE VIEW current_month_spending AS
SELECT 
  user_id,
  category,
  SUM(amount) as total_spent,
  COUNT(*) as transaction_count
FROM public.transactions
WHERE 
  type = 'expense'
  AND EXTRACT(YEAR FROM date) = EXTRACT(YEAR FROM CURRENT_DATE)
  AND EXTRACT(MONTH FROM date) = EXTRACT(MONTH FROM CURRENT_DATE)
GROUP BY user_id, category;

-- View for budget vs actual spending
CREATE OR REPLACE VIEW budget_vs_actual AS
SELECT 
  b.user_id,
  b.category,
  b.monthly_limit,
  COALESCE(cms.total_spent, 0) as actual_spent,
  ROUND((COALESCE(cms.total_spent, 0) / b.monthly_limit) * 100, 2) as usage_percentage,
  b.monthly_limit - COALESCE(cms.total_spent, 0) as remaining
FROM public.budgets b
LEFT JOIN current_month_spending cms 
  ON b.user_id = cms.user_id AND b.category = cms.category;

-- ============================================
-- COMMENTS (Documentation)
-- ============================================

COMMENT ON TABLE public.transactions IS 'Stores all user financial transactions including income and expenses';
COMMENT ON TABLE public.budgets IS 'Monthly budget limits per category for each user';
COMMENT ON TABLE public.monthly_summaries IS 'Pre-calculated monthly financial summaries for performance optimization';
COMMENT ON TABLE public.user_preferences IS 'User-specific application settings and preferences';

COMMENT ON COLUMN public.transactions.type IS 'Transaction type: income or expense';
COMMENT ON COLUMN public.transactions.category IS 'User-defined category for transaction organization';
COMMENT ON COLUMN public.transactions.amount IS 'Transaction amount in user currency (always positive)';

COMMENT ON FUNCTION recalculate_monthly_summary IS 'Recalculates and updates monthly summary for a specific user and month';
COMMENT ON VIEW budget_vs_actual IS 'Compares budgeted amounts with actual spending for current month';
