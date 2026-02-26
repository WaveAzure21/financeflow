// components/charts/SavingsTrendChart.tsx
'use client';

import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend, Area, AreaChart } from 'recharts';
import type { MonthlyTrend } from '@/lib/types/database';
import { formatCurrency } from '@/lib/utils/currency';
import { autoForecast } from '@/lib/forecast';
import { useMemo } from 'react';

interface SavingsTrendChartProps {
  data: MonthlyTrend[];
  showForecast?: boolean;
}

export function SavingsTrendChart({ data, showForecast = true }: SavingsTrendChartProps) {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];

    const historicalData = data.map(item => ({
      month: new Date(item.year, item.month - 1).toLocaleDateString('en-US', { 
        month: 'short',
        year: '2-digit'
      }),
      income: item.income,
      expenses: item.expenses,
      savings: item.savings,
      actual: true,
    }));

    if (!showForecast || data.length < 2) {
      return historicalData;
    }

    try {
      const forecast = autoForecast(data, 3);
      const forecastData = forecast.forecast
        .slice(data.length) // Only future predictions
        .map(item => ({
          month: new Date(item.month).toLocaleDateString('en-US', { 
            month: 'short',
            year: '2-digit'
          }),
          income: undefined,
          expenses: undefined,
          savings: undefined,
          forecastSavings: item.predicted,
          forecastLower: item.confidence?.lower,
          forecastUpper: item.confidence?.upper,
          actual: false,
        }));

      return [...historicalData, ...forecastData];
    } catch (error) {
      console.error('Forecast error:', error);
      return historicalData;
    }
  }, [data, showForecast]);

  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <p className="text-slate-500 mb-2">No trend data available</p>
          <p className="text-sm text-slate-400">Add transactions to see your savings trend</p>
        </div>
      </div>
    );
  }

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const isActual = payload[0].payload.actual;
      
      return (
        <div className="bg-white px-4 py-3 rounded-xl shadow-lg border border-slate-200">
          <p className="font-medium text-slate-900 mb-2">{label}</p>
          
          {isActual ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-emerald-600">Income:</span>
                <span className="text-sm font-medium text-slate-900">
                  {formatCurrency(payload[0].payload.income)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-rose-600">Expenses:</span>
                <span className="text-sm font-medium text-slate-900">
                  {formatCurrency(payload[0].payload.expenses)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4 pt-1 border-t border-slate-200">
                <span className="text-xs text-blue-600">Savings:</span>
                <span className="text-sm font-semibold text-slate-900">
                  {formatCurrency(payload[0].payload.savings)}
                </span>
              </div>
            </div>
          ) : (
            <div className="space-y-1">
              <div className="flex items-center justify-between gap-4">
                <span className="text-xs text-blue-600">Projected:</span>
                <span className="text-sm font-medium text-slate-900">
                  {formatCurrency(payload[0].payload.forecastSavings)}
                </span>
              </div>
              {payload[0].payload.forecastLower && (
                <div className="text-xs text-slate-500 mt-1">
                  Range: {formatCurrency(payload[0].payload.forecastLower)} - {formatCurrency(payload[0].payload.forecastUpper)}
                </div>
              )}
            </div>
          )}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="w-full h-80">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="colorSavings" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
            </linearGradient>
            <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#94a3b8" stopOpacity={0.2}/>
              <stop offset="95%" stopColor="#94a3b8" stopOpacity={0}/>
            </linearGradient>
          </defs>
          
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          
          <XAxis 
            dataKey="month" 
            stroke="#64748b"
            style={{ fontSize: '12px' }}
            tickMargin={8}
          />
          
          <YAxis 
            stroke="#64748b"
            style={{ fontSize: '12px' }}
            tickFormatter={(value) => `$${(value / 1000).toFixed(0)}k`}
            tickMargin={8}
          />
          
          <Tooltip content={<CustomTooltip />} />
          
          <Legend 
            verticalAlign="top" 
            height={36}
            iconType="line"
            wrapperStyle={{ fontSize: '12px' }}
          />
          
          {/* Income Line */}
          <Line
            type="monotone"
            dataKey="income"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ fill: '#10b981', r: 4 }}
            activeDot={{ r: 6 }}
            name="Income"
            connectNulls
          />
          
          {/* Expenses Line */}
          <Line
            type="monotone"
            dataKey="expenses"
            stroke="#ef4444"
            strokeWidth={2}
            dot={{ fill: '#ef4444', r: 4 }}
            activeDot={{ r: 6 }}
            name="Expenses"
            connectNulls
          />
          
          {/* Actual Savings Area */}
          <Area
            type="monotone"
            dataKey="savings"
            stroke="#3b82f6"
            strokeWidth={2}
            fill="url(#colorSavings)"
            name="Savings"
            dot={{ fill: '#3b82f6', r: 4 }}
            activeDot={{ r: 6 }}
            connectNulls
          />
          
          {/* Forecast Savings Line */}
          {showForecast && (
            <Line
              type="monotone"
              dataKey="forecastSavings"
              stroke="#94a3b8"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ fill: '#94a3b8', r: 4 }}
              activeDot={{ r: 6 }}
              name="Forecast"
              connectNulls
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
