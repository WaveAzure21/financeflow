// app/(dashboard)/dashboard/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { SummaryCard } from '@/components/dashboard/SummaryCard';
import { SpendingPieChart } from '@/components/charts/SpendingPieChart';
import { SavingsTrendChart } from '@/components/charts/SavingsTrendChart';
import { OverspendingAlert } from '@/components/dashboard/OverspendingAlert';
import type { Budget, CategorySpending, MonthlyTrend } from '@/lib/types/database';
import { detectTrend, calculateSavingsRate } from '@/lib/forecast';

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState({
    totalIncome: 0,
    totalExpenses: 0,
    netSavings: 0,
    budgetUsage: 0,
  });
  const [categorySpending, setCategorySpending] = useState<CategorySpending[]>([]);
  const [monthlyTrends, setMonthlyTrends] = useState<MonthlyTrend[]>([]);
  const [overspendingCategories, setOverspendingCategories] = useState<string[]>([]);
  const [insights, setInsights] = useState<Array<{icon: string, text: string, type: 'positive' | 'negative' | 'neutral'}>>([]);
  const [hasData, setHasData] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const currentDate = new Date();
      const currentYear = currentDate.getFullYear();
      const currentMonth = currentDate.getMonth() + 1;

      // Get current month summary
      const { data: currentSummary } = await (supabase as any)
        .from('monthly_summaries')
        .select('*')
        .eq('user_id', user.id)
        .eq('year', currentYear)
        .eq('month', currentMonth)
        .single();

      // Get previous month summary for comparison
      const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
      const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
      
      const { data: previousSummary } = await supabase
        .from('monthly_summaries')
        .select('*')
        .eq('user_id', user.id)
        .eq('year', prevYear)
        .eq('month', prevMonth)
        .single();

      let budgetUsagePercentage = 0;

      if (currentSummary) {
        setHasData(true);
        
        // Calculate budget usage percentage - get budgets for current month
        const { data: rawBudgetData } = await supabase
  .from('budgets')
  .select('*')
  .eq('user_id', user.id)
  .eq('month', currentMonth)
  .eq('year', currentYear);

const budgetData = rawBudgetData as Budget[] | null;

        if (budgetData && budgetData.length > 0) {
          const totalBudget = budgetData.reduce((sum, b) => sum + b.monthly_limit, 0);
          if (totalBudget > 0) {
            budgetUsagePercentage = (currentSummary.total_expenses / totalBudget) * 100;
          }
        }

        setSummary({
          totalIncome: currentSummary.total_income,
          totalExpenses: currentSummary.total_expenses,
          netSavings: currentSummary.net_savings,
          budgetUsage: Math.round(budgetUsagePercentage * 10) / 10, // Round to 1 decimal
        });
      }

      // Get category spending
      const { data: rawTransactions } = await supabase
  .from('transactions')
  .select('category, amount')
  .eq('user_id', user.id)
  .eq('type', 'expense')
  .gte('date', `${currentYear}-${String(currentMonth).padStart(2, '0')}-01`)
  .lte('date', `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-01`);

const transactions = rawTransactions as { category: string; amount: number }[] | null;

      if (transactions && transactions.length > 0) {
        setHasData(true);
        const categoryMap = new Map<string, number>();
        transactions.forEach(t => {
          categoryMap.set(t.category, (categoryMap.get(t.category) || 0) + t.amount);
        });

        const totalSpending = Array.from(categoryMap.values()).reduce((a, b) => a + b, 0);
        const spending: CategorySpending[] = Array.from(categoryMap.entries()).map(([category, amount]) => ({
          category,
          amount,
          percentage: (amount / totalSpending) * 100,
          transaction_count: transactions.filter(t => t.category === category).length,
        }));

        setCategorySpending(spending);
      }

      // Get last 6 months trends
      const { data: summaries } = await (supabase as any)
        .from('monthly_summaries')
        .select('*')
        .eq('user_id', user.id)
        .order('year', { ascending: false })
        .order('month', { ascending: false })
        .limit(6);

      if (summaries && summaries.length > 0) {
        setHasData(true);
        const trends: MonthlyTrend[] = summaries.reverse().map((s: any) => ({
          year: s.year,
          month: s.month,
          date: `${s.year}-${String(s.month).padStart(2, '0')}`,
          income: s.total_income,
          expenses: s.total_expenses,
          savings: s.net_savings,
        }));
        setMonthlyTrends(trends);

        // Generate dynamic insights based on actual data
        generateInsights(currentSummary, previousSummary, trends, categorySpending);
      }

      // Check overspending for current month
      const { data: rawBudgetCheck } = await supabase
  .from('budgets')
  .select('category, monthly_limit')
  .eq('user_id', user.id)
  .eq('month', currentMonth)
  .eq('year', currentYear);

const budgetData = rawBudgetCheck as { category: string; monthly_limit: number }[] | null;

      if (budgetData && transactions) {
        const categoryMap = new Map<string, number>();
        transactions.forEach(t => {
          categoryMap.set(t.category, (categoryMap.get(t.category) || 0) + t.amount);
        });

        const overbudget = budgetData
          .filter(budget => {
            const spent = categoryMap.get(budget.category) || 0;
            return spent > budget.monthly_limit;
          })
          .map(b => b.category);
        
        setOverspendingCategories(overbudget);
      }

    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateInsights = (
    current: any,
    previous: any,
    trends: MonthlyTrend[],
    spending: CategorySpending[]
  ) => {
    const newInsights: Array<{icon: string, text: string, type: 'positive' | 'negative' | 'neutral'}> = [];

    if (!current) return;

    // Savings rate insight
    if (current.total_income > 0) {
      const savingsRate = calculateSavingsRate(current.total_income, current.total_expenses);
      if (savingsRate > 20) {
        newInsights.push({
          icon: '🎯',
          text: `Great job! You're saving ${savingsRate.toFixed(1)}% of your income this month`,
          type: 'positive'
        });
      } else if (savingsRate < 5 && savingsRate > 0) {
        newInsights.push({
          icon: '💡',
          text: `Your savings rate is ${savingsRate.toFixed(1)}%. Try to increase it to at least 10%`,
          type: 'neutral'
        });
      } else if (savingsRate < 0) {
        newInsights.push({
          icon: '⚠️',
          text: 'You spent more than you earned this month. Consider reviewing your expenses',
          type: 'negative'
        });
      }
    }

    // Compare with previous month
    if (previous && current) {
      const savingsChange = ((current.net_savings - previous.net_savings) / Math.abs(previous.net_savings || 1)) * 100;
      if (savingsChange > 10) {
        newInsights.push({
          icon: '📈',
          text: `Your savings increased by ${savingsChange.toFixed(0)}% compared to last month`,
          type: 'positive'
        });
      } else if (savingsChange < -10) {
        newInsights.push({
          icon: '📉',
          text: `Your savings decreased by ${Math.abs(savingsChange).toFixed(0)}% compared to last month`,
          type: 'negative'
        });
      }
    }

    // Trend analysis
    if (trends.length >= 3) {
      const trend = detectTrend(trends);
      if (trend === 'increasing') {
        newInsights.push({
          icon: '🚀',
          text: 'Your savings trend is increasing over the past few months. Keep it up!',
          type: 'positive'
        });
      } else if (trend === 'decreasing') {
        newInsights.push({
          icon: '💡',
          text: 'Your savings have been declining. Review your spending patterns',
          type: 'neutral'
        });
      }
    }

    // Top spending category
    if (spending.length > 0) {
      const topCategory = spending.reduce((max, cat) => cat.amount > max.amount ? cat : max, spending[0]);
      if (topCategory.percentage > 30) {
        newInsights.push({
          icon: '📊',
          text: `${topCategory.category} is ${topCategory.percentage.toFixed(0)}% of your spending. Consider if this aligns with your priorities`,
          type: 'neutral'
        });
      }
    }

    // Budget suggestion
    if (!spending.some(s => s.category)) {
      newInsights.push({
        icon: '💡',
        text: 'Set budgets for your spending categories to better track your progress',
        type: 'neutral'
      });
    }

    setInsights(newInsights);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-slate-200 dark:bg-slate-700 rounded w-48"></div>
          <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-32"></div>
        </div>
      </div>
    );
  }

  // Show welcome message if no data
  if (!hasData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <header className="mb-8">
            <h1 className="text-3xl font-light tracking-tight text-slate-900 dark:text-white mb-2">
              Welcome to FinanceFlow
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Get started by adding your first transaction
            </p>
          </header>

          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center">
            <div className="mb-6">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 dark:bg-blue-900/30 rounded-full mb-4">
                <svg className="w-10 h-10 text-blue-600 dark:text-blue-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
              <h2 className="text-2xl font-semibold text-slate-900 dark:text-white mb-2">
                No transactions yet
              </h2>
              <p className="text-slate-600 dark:text-slate-400 mb-8 max-w-md mx-auto">
                Start tracking your finances by adding income and expenses. Your dashboard will come to life with insights and visualizations.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto">
              <div className="text-left p-6 bg-slate-50 dark:bg-slate-900 rounded-xl">
                <div className="text-3xl mb-3">📊</div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Track Transactions</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Add income and expenses to see your financial overview</p>
              </div>

              <div className="text-left p-6 bg-slate-50 dark:bg-slate-900 rounded-xl">
                <div className="text-3xl mb-3">🎯</div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">Set Budgets</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Create spending limits and track your progress</p>
              </div>

              <div className="text-left p-6 bg-slate-50 dark:bg-slate-900 rounded-xl">
                <div className="text-3xl mb-3">📈</div>
                <h3 className="font-semibold text-slate-900 dark:text-white mb-2">View Insights</h3>
                <p className="text-sm text-slate-600 dark:text-slate-400">Get personalized insights based on your data</p>
              </div>
            </div>

            <div className="mt-8">
              <a
                href="/transactions"
                className="inline-block px-8 py-3 bg-slate-900 dark:bg-slate-700 text-white font-medium rounded-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-all shadow-sm"
              >
                Add Your First Transaction
              </a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <header className="mb-8">
          <h1 className="text-3xl font-light tracking-tight text-slate-900 dark:text-white mb-2">
            Financial Overview
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            {new Date().toLocaleDateString('en-US', { 
              month: 'long', 
              year: 'numeric' 
            })}
          </p>
        </header>

        {/* Overspending Alerts */}
        {overspendingCategories.length > 0 && (
          <div className="mb-6">
            <OverspendingAlert categories={overspendingCategories} />
          </div>
        )}

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <SummaryCard
            title="Total Income"
            value={summary.totalIncome}
            type="income"
            trend={0}
          />
          <SummaryCard
            title="Total Expenses"
            value={summary.totalExpenses}
            type="expense"
            trend={0}
          />
          <SummaryCard
            title="Net Savings"
            value={summary.netSavings}
            type="savings"
            trend={0}
          />
          <SummaryCard
            title="Budget Usage"
            value={summary.budgetUsage}
            type="percentage"
            trend={0}
          />
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Spending Breakdown */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-lg font-medium text-slate-900 dark:text-white mb-4">
              Spending by Category
            </h2>
            <SpendingPieChart data={categorySpending} />
          </div>

          {/* Savings Trend */}
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6">
            <h2 className="text-lg font-medium text-slate-900 dark:text-white mb-4">
              Savings Trend
            </h2>
            <SavingsTrendChart data={monthlyTrends} />
          </div>
        </div>

        {/* Insights Section - Only shows when there are insights */}
        {insights.length > 0 && (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl shadow-sm border border-blue-100 dark:border-blue-800 p-6">
            <h2 className="text-lg font-medium text-slate-900 dark:text-white mb-3">
              Financial Insights
            </h2>
            <div className="space-y-3">
              {insights.map((insight, index) => (
                <InsightCard
                  key={index}
                  icon={insight.icon}
                  text={insight.text}
                  type={insight.type}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// Helper component for insights
function InsightCard({ icon, text, type }: { 
  icon: string; 
  text: string; 
  type: 'positive' | 'negative' | 'neutral' 
}) {
  const bgColor = {
    positive: 'bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800',
    negative: 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800',
    neutral: 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700',
  }[type];

  return (
    <div className={`flex items-start gap-3 p-4 rounded-xl border ${bgColor}`}>
      <span className="text-2xl">{icon}</span>
      <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{text}</p>
    </div>
  );
}
