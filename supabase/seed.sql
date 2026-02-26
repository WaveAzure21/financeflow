-- Sample Seed Data for Testing
-- File: supabase/seed.sql
-- Run this AFTER creating a test user account

-- ⚠️ IMPORTANT: Replace 'YOUR_USER_ID_HERE' with your actual user ID
-- Get your user ID by:
-- 1. Register an account
-- 2. Run: SELECT id FROM auth.users WHERE email = 'your@email.com';

-- Set your user ID here
DO $$
DECLARE
  test_user_id UUID := 'YOUR_USER_ID_HERE'; -- ⚠️ REPLACE THIS
BEGIN

-- Delete existing data for this user (for re-running seed)
DELETE FROM transactions WHERE user_id = test_user_id;
DELETE FROM budgets WHERE user_id = test_user_id;
DELETE FROM monthly_summaries WHERE user_id = test_user_id;
DELETE FROM user_preferences WHERE user_id = test_user_id;

-- Insert user preferences
INSERT INTO user_preferences (user_id, currency, theme)
VALUES (test_user_id, 'USD', 'light');

-- Insert sample budgets
INSERT INTO budgets (user_id, category, monthly_limit)
VALUES 
  (test_user_id, 'Housing', 1500.00),
  (test_user_id, 'Transportation', 400.00),
  (test_user_id, 'Food', 600.00),
  (test_user_id, 'Utilities', 200.00),
  (test_user_id, 'Entertainment', 300.00),
  (test_user_id, 'Shopping', 250.00),
  (test_user_id, 'Healthcare', 150.00);

-- Insert sample transactions for last 6 months
-- Month 1 (6 months ago)
INSERT INTO transactions (user_id, type, category, amount, date, description)
VALUES
  (test_user_id, 'income', 'Salary', 5000.00, CURRENT_DATE - INTERVAL '6 months', 'Monthly salary'),
  (test_user_id, 'expense', 'Housing', 1400.00, CURRENT_DATE - INTERVAL '6 months', 'Rent payment'),
  (test_user_id, 'expense', 'Food', 520.00, CURRENT_DATE - INTERVAL '6 months', 'Groceries'),
  (test_user_id, 'expense', 'Transportation', 350.00, CURRENT_DATE - INTERVAL '6 months', 'Gas and metro'),
  (test_user_id, 'expense', 'Utilities', 180.00, CURRENT_DATE - INTERVAL '6 months', 'Electric and water'),
  (test_user_id, 'expense', 'Entertainment', 200.00, CURRENT_DATE - INTERVAL '6 months', 'Movies and dining');

-- Month 2 (5 months ago)
INSERT INTO transactions (user_id, type, category, amount, date, description)
VALUES
  (test_user_id, 'income', 'Salary', 5000.00, CURRENT_DATE - INTERVAL '5 months', 'Monthly salary'),
  (test_user_id, 'income', 'Freelance', 800.00, CURRENT_DATE - INTERVAL '5 months', 'Side project'),
  (test_user_id, 'expense', 'Housing', 1400.00, CURRENT_DATE - INTERVAL '5 months', 'Rent payment'),
  (test_user_id, 'expense', 'Food', 580.00, CURRENT_DATE - INTERVAL '5 months', 'Groceries'),
  (test_user_id, 'expense', 'Transportation', 380.00, CURRENT_DATE - INTERVAL '5 months', 'Gas and metro'),
  (test_user_id, 'expense', 'Utilities', 190.00, CURRENT_DATE - INTERVAL '5 months', 'Electric and water'),
  (test_user_id, 'expense', 'Shopping', 320.00, CURRENT_DATE - INTERVAL '5 months', 'Clothing'),
  (test_user_id, 'expense', 'Entertainment', 250.00, CURRENT_DATE - INTERVAL '5 months', 'Concert tickets');

-- Month 3 (4 months ago)
INSERT INTO transactions (user_id, type, category, amount, date, description)
VALUES
  (test_user_id, 'income', 'Salary', 5000.00, CURRENT_DATE - INTERVAL '4 months', 'Monthly salary'),
  (test_user_id, 'expense', 'Housing', 1400.00, CURRENT_DATE - INTERVAL '4 months', 'Rent payment'),
  (test_user_id, 'expense', 'Food', 610.00, CURRENT_DATE - INTERVAL '4 months', 'Groceries'),
  (test_user_id, 'expense', 'Transportation', 360.00, CURRENT_DATE - INTERVAL '4 months', 'Gas and metro'),
  (test_user_id, 'expense', 'Utilities', 175.00, CURRENT_DATE - INTERVAL '4 months', 'Electric and water'),
  (test_user_id, 'expense', 'Healthcare', 120.00, CURRENT_DATE - INTERVAL '4 months', 'Pharmacy'),
  (test_user_id, 'expense', 'Entertainment', 280.00, CURRENT_DATE - INTERVAL '4 months', 'Restaurants');

-- Month 4 (3 months ago)
INSERT INTO transactions (user_id, type, category, amount, date, description)
VALUES
  (test_user_id, 'income', 'Salary', 5200.00, CURRENT_DATE - INTERVAL '3 months', 'Monthly salary (raise!)'),
  (test_user_id, 'expense', 'Housing', 1400.00, CURRENT_DATE - INTERVAL '3 months', 'Rent payment'),
  (test_user_id, 'expense', 'Food', 590.00, CURRENT_DATE - INTERVAL '3 months', 'Groceries'),
  (test_user_id, 'expense', 'Transportation', 390.00, CURRENT_DATE - INTERVAL '3 months', 'Gas and metro'),
  (test_user_id, 'expense', 'Utilities', 185.00, CURRENT_DATE - INTERVAL '3 months', 'Electric and water'),
  (test_user_id, 'expense', 'Shopping', 180.00, CURRENT_DATE - INTERVAL '3 months', 'Shoes'),
  (test_user_id, 'expense', 'Entertainment', 320.00, CURRENT_DATE - INTERVAL '3 months', 'Weekend trip');

-- Month 5 (2 months ago)
INSERT INTO transactions (user_id, type, category, amount, date, description)
VALUES
  (test_user_id, 'income', 'Salary', 5200.00, CURRENT_DATE - INTERVAL '2 months', 'Monthly salary'),
  (test_user_id, 'income', 'Investments', 150.00, CURRENT_DATE - INTERVAL '2 months', 'Dividends'),
  (test_user_id, 'expense', 'Housing', 1400.00, CURRENT_DATE - INTERVAL '2 months', 'Rent payment'),
  (test_user_id, 'expense', 'Food', 620.00, CURRENT_DATE - INTERVAL '2 months', 'Groceries'),
  (test_user_id, 'expense', 'Transportation', 370.00, CURRENT_DATE - INTERVAL '2 months', 'Gas and metro'),
  (test_user_id, 'expense', 'Utilities', 195.00, CURRENT_DATE - INTERVAL '2 months', 'Electric and water'),
  (test_user_id, 'expense', 'Healthcare', 180.00, CURRENT_DATE - INTERVAL '2 months', 'Doctor visit'),
  (test_user_id, 'expense', 'Entertainment', 290.00, CURRENT_DATE - INTERVAL '2 months', 'Dining out');

-- Month 6 (1 month ago)
INSERT INTO transactions (user_id, type, category, amount, date, description)
VALUES
  (test_user_id, 'income', 'Salary', 5200.00, CURRENT_DATE - INTERVAL '1 month', 'Monthly salary'),
  (test_user_id, 'expense', 'Housing', 1400.00, CURRENT_DATE - INTERVAL '1 month', 'Rent payment'),
  (test_user_id, 'expense', 'Food', 630.00, CURRENT_DATE - INTERVAL '1 month', 'Groceries'),
  (test_user_id, 'expense', 'Transportation', 385.00, CURRENT_DATE - INTERVAL '1 month', 'Gas and metro'),
  (test_user_id, 'expense', 'Utilities', 200.00, CURRENT_DATE - INTERVAL '1 month', 'Electric and water'),
  (test_user_id, 'expense', 'Shopping', 420.00, CURRENT_DATE - INTERVAL '1 month', 'Electronics'),
  (test_user_id, 'expense', 'Entertainment', 310.00, CURRENT_DATE - INTERVAL '1 month', 'Entertainment');

-- Current Month
INSERT INTO transactions (user_id, type, category, amount, date, description)
VALUES
  (test_user_id, 'income', 'Salary', 5200.00, CURRENT_DATE - INTERVAL '5 days', 'Monthly salary'),
  (test_user_id, 'expense', 'Housing', 1400.00, CURRENT_DATE - INTERVAL '3 days', 'Rent payment'),
  (test_user_id, 'expense', 'Food', 120.00, CURRENT_DATE - INTERVAL '2 days', 'Grocery shopping'),
  (test_user_id, 'expense', 'Food', 45.00, CURRENT_DATE - INTERVAL '1 day', 'Restaurant'),
  (test_user_id, 'expense', 'Transportation', 60.00, CURRENT_DATE, 'Gas fill-up');

END $$;

-- Verify data
SELECT 
  'Transactions' as table_name,
  COUNT(*) as record_count
FROM transactions
UNION ALL
SELECT 
  'Budgets' as table_name,
  COUNT(*) as record_count
FROM budgets
UNION ALL
SELECT 
  'Monthly Summaries' as table_name,
  COUNT(*) as record_count
FROM monthly_summaries;

-- Show monthly summary
SELECT 
  year,
  month,
  total_income,
  total_expenses,
  net_savings
FROM monthly_summaries
ORDER BY year DESC, month DESC;
