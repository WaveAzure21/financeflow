-- Row Level Security Policies
-- File: supabase/migrations/002_rls_policies.sql

-- ============================================
-- ENABLE ROW LEVEL SECURITY
-- ============================================

ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.budgets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monthly_summaries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- ============================================
-- TRANSACTIONS POLICIES
-- ============================================

-- Policy: Users can view only their own transactions
CREATE POLICY "Users can view own transactions"
  ON public.transactions
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own transactions
CREATE POLICY "Users can insert own transactions"
  ON public.transactions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update only their own transactions
CREATE POLICY "Users can update own transactions"
  ON public.transactions
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete only their own transactions
CREATE POLICY "Users can delete own transactions"
  ON public.transactions
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- BUDGETS POLICIES
-- ============================================

-- Policy: Users can view only their own budgets
CREATE POLICY "Users can view own budgets"
  ON public.budgets
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own budgets
CREATE POLICY "Users can insert own budgets"
  ON public.budgets
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update only their own budgets
CREATE POLICY "Users can update own budgets"
  ON public.budgets
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can delete only their own budgets
CREATE POLICY "Users can delete own budgets"
  ON public.budgets
  FOR DELETE
  USING (auth.uid() = user_id);

-- ============================================
-- MONTHLY SUMMARIES POLICIES
-- ============================================

-- Policy: Users can view only their own monthly summaries
CREATE POLICY "Users can view own monthly summaries"
  ON public.monthly_summaries
  FOR SELECT
  USING (auth.uid() = user_id);

-- Note: INSERT/UPDATE/DELETE are handled by triggers, not direct user access
-- Only the database functions can modify monthly_summaries

-- ============================================
-- USER PREFERENCES POLICIES
-- ============================================

-- Policy: Users can view only their own preferences
CREATE POLICY "Users can view own preferences"
  ON public.user_preferences
  FOR SELECT
  USING (auth.uid() = user_id);

-- Policy: Users can insert their own preferences
CREATE POLICY "Users can insert own preferences"
  ON public.user_preferences
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update only their own preferences
CREATE POLICY "Users can update own preferences"
  ON public.user_preferences
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ============================================
-- FUNCTION SECURITY
-- ============================================

-- Grant execute permission on recalculate_monthly_summary to authenticated users
-- This is safe because the function only operates on the authenticated user's data
GRANT EXECUTE ON FUNCTION recalculate_monthly_summary TO authenticated;

-- ============================================
-- VIEW SECURITY
-- ============================================

-- Views inherit RLS from underlying tables
-- Grant select on views to authenticated users
GRANT SELECT ON current_month_spending TO authenticated;
GRANT SELECT ON budget_vs_actual TO authenticated;

-- ============================================
-- TESTING RLS POLICIES
-- ============================================

-- To test RLS policies in Supabase SQL Editor:
-- 
-- 1. Create test user (via Supabase Auth UI)
-- 2. Get user UUID from auth.users table
-- 3. Set role to test as that user:
--    SET request.jwt.claim.sub = 'USER_UUID_HERE';
-- 4. Try queries that should succeed:
--    SELECT * FROM transactions;
-- 5. Try queries that should fail:
--    SELECT * FROM transactions WHERE user_id != 'USER_UUID_HERE';
-- 6. Reset role:
--    RESET request.jwt.claim.sub;

-- ============================================
-- RLS POLICY EXPLANATIONS
-- ============================================

/*
WHAT IS ROW LEVEL SECURITY (RLS)?

RLS is a PostgreSQL feature that restricts which rows users can access in a table.
Instead of all-or-nothing table permissions, RLS lets you define fine-grained rules
for each row based on the authenticated user.

HOW IT WORKS IN SUPABASE:

1. Supabase Auth creates users in the auth.users table
2. When a user authenticates, Supabase sets auth.uid() to their user ID
3. RLS policies check auth.uid() against the user_id column in your tables
4. Users can only access rows where user_id matches their auth.uid()

POLICY TYPES:

- SELECT (FOR SELECT): Controls which rows users can read
- INSERT (FOR INSERT): Controls which rows users can create
- UPDATE (FOR UPDATE): Controls which rows users can modify
- DELETE (FOR DELETE): Controls which rows users can remove

USING vs WITH CHECK:

- USING: Conditions that must be true for the action (applies to SELECT, UPDATE, DELETE)
- WITH CHECK: Conditions that must be true for the resulting row (applies to INSERT, UPDATE)

For UPDATE:
- USING: Which existing rows can be updated
- WITH CHECK: What values the updated row can have

WHY THIS MATTERS FOR YOUR APP:

Without RLS:
- User A could access User B's transactions
- User A could delete User B's budgets
- User A could see User B's financial data

With RLS:
- Each user can ONLY access their own data
- Attempted access to other users' data returns empty results
- Database enforces security, not just application code
- Even if your frontend has a bug, data remains secure

BEST PRACTICES:

1. Always enable RLS on tables with user data
2. Test policies with multiple users
3. Use USING and WITH CHECK appropriately
4. Keep policies simple and readable
5. Document complex policies
6. Use indexes on user_id columns for performance
*/
