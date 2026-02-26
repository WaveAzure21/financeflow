// components/dashboard/OverspendingAlert.tsx
'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';

interface OverspendingAlertProps {
  categories: string[];
}

export function OverspendingAlert({ categories }: OverspendingAlertProps) {
  const [dismissedCategories, setDismissedCategories] = useState<Set<string>>(new Set());

  useEffect(() => {
    // Load dismissed categories from localStorage
    const dismissed = localStorage.getItem('dismissedBudgetAlerts');
    if (dismissed) {
      try {
        const parsed = JSON.parse(dismissed);
        setDismissedCategories(new Set(parsed));
      } catch (e) {
        console.error('Failed to parse dismissed alerts:', e);
      }
    }
  }, []);

  const handleDismiss = (category: string) => {
    const newDismissed = new Set(dismissedCategories);
    newDismissed.add(category);
    setDismissedCategories(newDismissed);
    
    // Save to localStorage
    localStorage.setItem('dismissedBudgetAlerts', JSON.stringify(Array.from(newDismissed)));
  };

  const handleDismissAll = () => {
    const newDismissed = new Set([...dismissedCategories, ...categories]);
    setDismissedCategories(newDismissed);
    localStorage.setItem('dismissedBudgetAlerts', JSON.stringify(Array.from(newDismissed)));
  };

  const handleClearDismissed = () => {
    setDismissedCategories(new Set());
    localStorage.removeItem('dismissedBudgetAlerts');
  };

  // Filter out dismissed categories
  const visibleCategories = categories.filter(cat => !dismissedCategories.has(cat));

  if (visibleCategories.length === 0) {
    return null;
  }

  return (
    <div className="bg-gradient-to-r from-amber-50 to-red-50 dark:from-amber-900/20 dark:to-red-900/20 border border-amber-200 dark:border-amber-800 rounded-2xl p-6 shadow-sm">
      <div className="flex items-start gap-4">
        <div className="flex-shrink-0">
          <div className="w-10 h-10 bg-amber-100 dark:bg-amber-900/40 rounded-full flex items-center justify-center">
            <svg 
              className="w-6 h-6 text-amber-600 dark:text-amber-400" 
              fill="none" 
              viewBox="0 0 24 24" 
              stroke="currentColor"
            >
              <path 
                strokeLinecap="round" 
                strokeLinejoin="round" 
                strokeWidth={2} 
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" 
              />
            </svg>
          </div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-4 mb-3">
            <div>
              <h3 className="text-lg font-semibold text-amber-900 dark:text-amber-300 mb-1">
                Budget Alert
              </h3>
              <p className="text-sm text-amber-800 dark:text-amber-400">
                You've exceeded your budget in {visibleCategories.length} {visibleCategories.length === 1 ? 'category' : 'categories'}
              </p>
            </div>

            <button
              onClick={handleDismissAll}
              className="flex-shrink-0 text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
              title="Dismiss all alerts"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="flex flex-wrap gap-2 mb-4">
            {visibleCategories.map((category) => (
              <div
                key={category}
                className="inline-flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-800 rounded-lg border border-amber-200 dark:border-amber-700 shadow-sm"
              >
                <span className="text-sm font-medium text-amber-900 dark:text-amber-300">
                  {category}
                </span>
                <button
                  onClick={() => handleDismiss(category)}
                  className="text-amber-600 dark:text-amber-400 hover:text-amber-700 dark:hover:text-amber-300 transition-colors"
                  title={`Dismiss ${category} alert`}
                >
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/budget"
              className="inline-flex items-center gap-2 px-4 py-2 bg-amber-600 dark:bg-amber-700 text-white text-sm font-medium rounded-lg hover:bg-amber-700 dark:hover:bg-amber-600 transition-all shadow-sm"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              Review Budgets
            </Link>

            <Link
              href="/transactions"
              className="inline-flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 text-amber-800 dark:text-amber-300 text-sm font-medium rounded-lg border border-amber-300 dark:border-amber-700 hover:bg-amber-50 dark:hover:bg-slate-700 transition-all"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
              View Transactions
            </Link>

            <button
              onClick={handleClearDismissed}
              className="text-xs text-amber-700 dark:text-amber-400 hover:text-amber-800 dark:hover:text-amber-300 underline transition-colors"
            >
              Show all dismissed alerts
            </button>
          </div>

          <div className="mt-4 pt-4 border-t border-amber-200 dark:border-amber-800">
            <p className="text-xs text-amber-700 dark:text-amber-400">
              💡 <strong>Tip:</strong> Dismissed alerts will reappear next month if you're still over budget. 
              Consider adjusting your budgets or reducing spending in these categories.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
