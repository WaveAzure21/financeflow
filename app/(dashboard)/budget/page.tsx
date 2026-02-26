// app/(dashboard)/budget/page.tsx
'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { Budget } from '@/lib/types/database';
import { formatCurrency } from '@/lib/utils/currency';

const CATEGORIES = [
  'Housing', 'Transportation', 'Food', 'Utilities',
  'Healthcare', 'Entertainment', 'Shopping', 'Education',
  'Dining', 'Travel', 'Fitness', 'Subscriptions', 'Other Expenses', 'Other'
];

type BudgetWithUsage = Budget & {
  spent: number;
  remaining: number;
  percentage: number;
  month?: number;
  year?: number;
}

export default function BudgetPage() {
  const [budgets, setBudgets] = useState<BudgetWithUsage[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());
  const [formData, setFormData] = useState({
    category: 'Food',
    monthly_limit: '',
  });

  useEffect(() => {
    loadBudgets();
  }, [selectedMonth, selectedYear]);

  const loadBudgets = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      // Get budgets for selected month
      const { data: rawBudgetData } = await supabase
  .from('budgets')
  .select('*')
  .eq('user_id', user.id)
  .eq('month', selectedMonth)
  .eq('year', selectedYear);

const budgetData = rawBudgetData as Budget[] | null;

      // Get spending for selected month
      const startDate = `${selectedYear}-${String(selectedMonth).padStart(2, '0')}-01`;
      const nextMonth = selectedMonth === 12 ? 1 : selectedMonth + 1;
      const nextYear = selectedMonth === 12 ? selectedYear + 1 : selectedYear;
      const endDate = `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`;

      const { data: rawTransactions } = await supabase
  .from('transactions')
  .select('category, amount')
  .eq('user_id', user.id)
  .eq('type', 'expense')
  .gte('date', startDate)
  .lt('date', endDate);

const transactions = rawTransactions as { category: string; amount: number }[] | null;

      // Calculate spending per category
      const spendingMap = new Map<string, number>();
      transactions?.forEach(t => {
        spendingMap.set(t.category, (spendingMap.get(t.category) || 0) + t.amount);
      });

      // Combine budget data with spending
      const budgetsWithUsage: BudgetWithUsage[] = (budgetData || []).map(budget => {
        const spent = spendingMap.get(budget.category) || 0;
        const remaining = budget.monthly_limit - spent;
        const percentage = (spent / budget.monthly_limit) * 100;

        return {
          ...budget,
          spent,
          remaining,
          percentage: Math.min(percentage, 100),
        };
      });

      setBudgets(budgetsWithUsage);
    } catch (error) {
      console.error('Error loading budgets:', error);
    } finally {
      setLoading(false);
    }
  };

  const copyFromPreviousMonth = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      // Get previous month's budgets
      const prevMonth = selectedMonth === 1 ? 12 : selectedMonth - 1;
      const prevYear = selectedMonth === 1 ? selectedYear - 1 : selectedYear;

      const { data: rawPrevBudgets } = await supabase
  .from('budgets')
  .select('category, monthly_limit')
  .eq('user_id', user.id)
  .eq('month', prevMonth)
  .eq('year', prevYear);

const prevBudgets = rawPrevBudgets as { category: string; monthly_limit: number }[] | null;

      if (!prevBudgets || prevBudgets.length === 0) {
        alert('No budgets found in previous month to copy.');
        return;
      }

      // Copy to current month
      const newBudgets = prevBudgets.map(budget => ({
        user_id: user.id,
        category: budget.category,
        monthly_limit: budget.monthly_limit,
        month: selectedMonth,
        year: selectedYear,
      }));

      const { error } = await (supabase as any)
        .from('budgets')
        .insert(newBudgets);

      if (error) throw error;

      loadBudgets();
      alert(`Copied ${prevBudgets.length} budgets from previous month!`);
    } catch (error: any) {
      console.error('Error copying budgets:', error);
      alert('Failed to copy budgets: ' + error.message);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      if (editingId) {
        // Update existing budget
        const { error } = await (supabase as any)
          .from('budgets')
          .update({
            monthly_limit: parseFloat(formData.monthly_limit),
          })
          .eq('id', editingId);

        if (error) throw error;
      } else {
        // Create new budget
        const { error } = await (supabase as any)
          .from('budgets')
          .upsert([
            {
              user_id: user.id,
              category: formData.category,
              monthly_limit: parseFloat(formData.monthly_limit),
              month: selectedMonth,
              year: selectedYear,
            }
          ], {
            onConflict: 'user_id,category,month,year'
          });

        if (error) throw error;
      }

      setFormData({
        category: 'Food',
        monthly_limit: '',
      });
      setShowForm(false);
      setEditingId(null);
      loadBudgets();
    } catch (error) {
      console.error('Error saving budget:', error);
    }
  };

  const handleEdit = (budget: BudgetWithUsage) => {
    setFormData({
      category: budget.category,
      monthly_limit: budget.monthly_limit.toString(),
    });
    setEditingId(budget.id);
    setShowForm(true);
  };

  const handleCancelEdit = () => {
    setFormData({
      category: 'Food',
      monthly_limit: '',
    });
    setEditingId(null);
    setShowForm(false);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this budget?')) return;

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from('budgets')
        .delete()
        .eq('id', id);

      if (error) throw error;
      loadBudgets();
    } catch (error) {
      console.error('Error deleting budget:', error);
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-rose-500 dark:bg-rose-600';
    if (percentage >= 80) return 'bg-amber-500 dark:bg-amber-600';
    return 'bg-emerald-500 dark:bg-emerald-600';
  };

  const getProgressBgColor = (percentage: number) => {
    if (percentage >= 100) return 'bg-rose-100 dark:bg-rose-900/30';
    if (percentage >= 80) return 'bg-amber-100 dark:bg-amber-900/30';
    return 'bg-emerald-100 dark:bg-emerald-900/30';
  };

  const totalBudget = budgets.reduce((sum, b) => sum + b.monthly_limit, 0);
  const totalSpent = budgets.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = totalBudget - totalSpent;
  const overallPercentage = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

  // Generate month options (current + past 12 months + next 3 months)
  const monthOptions = [];
  const now = new Date();
  for (let i = -12; i <= 3; i++) {
    const date = new Date(now.getFullYear(), now.getMonth() + i, 1);
    monthOptions.push({
      month: date.getMonth() + 1,
      year: date.getFullYear(),
      label: date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
    });
  }

  const isCurrentMonth = selectedMonth === new Date().getMonth() + 1 && selectedYear === new Date().getFullYear();
  const isFutureMonth = new Date(selectedYear, selectedMonth - 1) > now;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-slate-50 dark:from-slate-900 dark:via-slate-800 dark:to-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-light tracking-tight text-slate-900 dark:text-white mb-2">
              Budget Management
            </h1>
            <p className="text-slate-600 dark:text-slate-400">
              Set spending limits and track your progress
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            {/* Month Selector */}
            <select
              value={`${selectedYear}-${selectedMonth}`}
              onChange={(e) => {
                const [year, month] = e.target.value.split('-');
                setSelectedYear(parseInt(year));
                setSelectedMonth(parseInt(month));
              }}
              className="px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-800 dark:text-white"
            >
              {monthOptions.map(opt => (
                <option key={`${opt.year}-${opt.month}`} value={`${opt.year}-${opt.month}`}>
                  {opt.label}
                  {opt.month === new Date().getMonth() + 1 && opt.year === new Date().getFullYear() && ' (Current)'}
                </option>
              ))}
            </select>

            {budgets.length === 0 && !isFutureMonth && (
              <button
                onClick={copyFromPreviousMonth}
                className="px-4 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-all flex items-center gap-2"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy from Previous
              </button>
            )}
            
            <button
              onClick={() => {
                if (!showForm) {
                  setShowForm(true);
                  setEditingId(null);
                  setFormData({
                    category: 'Food',
                    monthly_limit: '',
                  });
                } else {
                  handleCancelEdit();
                }
              }}
              className="px-6 py-2.5 bg-slate-900 dark:bg-slate-700 text-white font-medium rounded-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-all shadow-sm flex items-center gap-2"
            >
              {showForm ? (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  Cancel
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  Add Budget
                </>
              )}
            </button>
          </div>
        </div>

        {/* Period Info */}
        <div className="mb-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-xl">
          <div className="flex items-start gap-3">
            <svg className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <div>
              <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                {isCurrentMonth ? 'Current Month Budget' : isFutureMonth ? 'Future Month Budget' : 'Historical Budget'}
              </p>
              <p className="text-xs text-blue-700 dark:text-blue-400 mt-1">
                {isCurrentMonth && 'You can edit and track your current month budget.'}
                {isFutureMonth && 'Plan ahead by setting budgets for future months.'}
                {!isCurrentMonth && !isFutureMonth && 'View historical budget data. Changes will not affect current month.'}
              </p>
            </div>
          </div>
        </div>

        {/* Overall Progress */}
        {budgets.length > 0 && (
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-2xl shadow-sm border border-blue-100 dark:border-blue-800 p-6 mb-6">
            <h2 className="text-sm font-medium text-slate-600 dark:text-slate-400 mb-4">
              {monthOptions.find(m => m.month === selectedMonth && m.year === selectedYear)?.label} Summary
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Total Budget</p>
                <p className="text-2xl font-semibold text-slate-900 dark:text-white">{formatCurrency(totalBudget)}</p>
              </div>
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Total Spent</p>
                <p className="text-2xl font-semibold text-rose-600 dark:text-rose-400">{formatCurrency(totalSpent)}</p>
              </div>
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Remaining</p>
                <p className={`text-2xl font-semibold ${totalRemaining >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {totalRemaining >= 0 ? formatCurrency(totalRemaining) : `-${formatCurrency(Math.abs(totalRemaining))}`}
                </p>
              </div>
              <div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mb-1">Usage</p>
                <p className="text-2xl font-semibold text-slate-900 dark:text-white">{overallPercentage.toFixed(1)}%</p>
              </div>
            </div>
            
            <div className="relative h-4 bg-white dark:bg-slate-800 rounded-full overflow-hidden border border-blue-200 dark:border-blue-700">
              <div
                className={`h-full transition-all duration-500 ${getProgressColor(overallPercentage)}`}
                style={{ width: `${Math.min(overallPercentage, 100)}%` }}
              ></div>
            </div>
          </div>
        )}

        {/* Add Budget Form */}
        {showForm && (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 mb-6">
            <h2 className="text-lg font-medium text-slate-900 dark:text-white mb-4">
              {editingId ? 'Edit Budget' : `Set Budget for ${monthOptions.find(m => m.month === selectedMonth && m.year === selectedYear)?.label}`}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    disabled={editingId !== null}
                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-900 dark:text-white disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                  {editingId && (
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Category cannot be changed when editing</p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Monthly Limit
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formData.monthly_limit}
                    onChange={(e) => setFormData({ ...formData, monthly_limit: e.target.value })}
                    placeholder="0.00"
                    className="w-full px-4 py-2 border border-slate-300 dark:border-slate-600 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 dark:bg-slate-900 dark:text-white"
                  />
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  type="submit"
                  className="px-6 py-2 bg-slate-900 dark:bg-slate-700 text-white font-medium rounded-lg hover:bg-slate-800 dark:hover:bg-slate-600 transition-all"
                >
                  {editingId ? 'Update Budget' : 'Save Budget'}
                </button>
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  className="px-6 py-2 border border-slate-300 dark:border-slate-600 text-slate-700 dark:text-slate-300 font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-all"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        )}

        {/* Budget Cards */}
        {loading ? (
          <div className="text-center py-12 text-slate-500 dark:text-slate-400">Loading...</div>
        ) : budgets.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-12 text-center">
            <div className="text-slate-400 dark:text-slate-600 mb-3">
              <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-slate-600 dark:text-slate-400 font-medium mb-2">No budgets for this month</p>
            <p className="text-sm text-slate-500 dark:text-slate-500 mb-4">
              {isFutureMonth 
                ? 'Create budgets to plan ahead for this month' 
                : 'Create your first budget or copy from previous month'}
            </p>
            {!isFutureMonth && (
              <button
                onClick={copyFromPreviousMonth}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-all"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy from Previous Month
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {budgets.map((budget) => (
              <div
                key={budget.id}
                className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-700 p-6 hover:shadow-md transition-all"
              >
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                    {budget.category}
                  </h3>
                  <div className="flex gap-3">
                    <button
                      onClick={() => handleEdit(budget)}
                      className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 text-sm font-medium transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDelete(budget.id)}
                      className="text-rose-600 dark:text-rose-400 hover:text-rose-700 dark:hover:text-rose-300 text-sm font-medium transition-colors"
                    >
                      Delete
                    </button>
                  </div>
                </div>

                {/* Amount Breakdown */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="text-center p-3 bg-slate-50 dark:bg-slate-900 rounded-lg">
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Budget</p>
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatCurrency(budget.monthly_limit)}
                    </p>
                  </div>
                  <div className="text-center p-3 bg-rose-50 dark:bg-rose-900/30 rounded-lg">
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Spent</p>
                    <p className="text-sm font-semibold text-rose-700 dark:text-rose-400">
                      {formatCurrency(budget.spent)}
                    </p>
                  </div>
                  <div className={`text-center p-3 rounded-lg ${
                    budget.remaining >= 0 ? 'bg-emerald-50 dark:bg-emerald-900/30' : 'bg-rose-50 dark:bg-rose-900/30'
                  }`}>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mb-1">Left</p>
                    <p className={`text-sm font-semibold ${
                      budget.remaining >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'
                    }`}>
                      {budget.remaining >= 0 
                        ? formatCurrency(budget.remaining) 
                        : `-${formatCurrency(Math.abs(budget.remaining))}`
                      }
                    </p>
                  </div>
                </div>

                {/* Progress Bar */}
                <div className={`relative h-3 rounded-full overflow-hidden mb-3 ${getProgressBgColor(budget.percentage)}`}>
                  <div
                    className={`h-full transition-all duration-500 ${getProgressColor(budget.percentage)}`}
                    style={{ width: `${Math.min(budget.percentage, 100)}%` }}
                  ></div>
                </div>

                {/* Status */}
                <div className="flex justify-between items-center">
                  <span className={`text-sm font-medium ${
                    budget.percentage >= 100 ? 'text-rose-600 dark:text-rose-400' :
                    budget.percentage >= 80 ? 'text-amber-600 dark:text-amber-400' :
                    'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {budget.percentage.toFixed(1)}% used
                  </span>
                  {budget.percentage >= 100 && (
                    <span className="text-xs text-rose-600 dark:text-rose-400 font-medium">
                      ⚠️ Over budget
                    </span>
                  )}
                  {budget.percentage >= 80 && budget.percentage < 100 && (
                    <span className="text-xs text-amber-600 dark:text-amber-400 font-medium">
                      ⚠️ Almost there
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
