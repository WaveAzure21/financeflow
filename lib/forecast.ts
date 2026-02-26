// lib/forecast.ts
// Financial forecasting algorithms for savings prediction

import { MonthlyTrend, ForecastDataPoint, ForecastResult } from './types/database';

/**
 * Simple Moving Average (SMA) Forecasting
 * Predicts future savings based on the average of the last N months
 * 
 * @param historicalData - Array of monthly financial data
 * @param periods - Number of periods to forecast (default: 6 months)
 * @param window - Number of historical months to average (default: 3)
 * @returns Forecast result with predicted values
 */
export function movingAverageForecast(
  historicalData: MonthlyTrend[],
  periods: number = 6,
  window: number = 3
): ForecastResult {
  if (historicalData.length < window) {
    throw new Error(`Insufficient data for moving average. Need at least ${window} months of history.`);
  }

  // Sort data by date (oldest to newest)
  const sortedData = [...historicalData].sort((a, b) => {
    const dateA = new Date(a.year, a.month - 1);
    const dateB = new Date(b.year, b.month - 1);
    return dateA.getTime() - dateB.getTime();
  });

  // Calculate moving average from last N months
  const recentData = sortedData.slice(-window);
  const averageSavings = recentData.reduce((sum, item) => sum + item.savings, 0) / window;

  // Generate forecast
  const lastMonth = sortedData[sortedData.length - 1];
  const lastDate = new Date(lastMonth.year, lastMonth.month - 1);
  
  const forecast: ForecastDataPoint[] = [];

  // Add historical data points
  sortedData.forEach(item => {
    forecast.push({
      month: `${item.year}-${String(item.month).padStart(2, '0')}`,
      actual: item.savings,
      predicted: item.savings,
    });
  });

  // Add future predictions
  for (let i = 1; i <= periods; i++) {
    const futureDate = new Date(lastDate);
    futureDate.setMonth(futureDate.getMonth() + i);
    
    const year = futureDate.getFullYear();
    const month = futureDate.getMonth() + 1;
    
    // Calculate confidence interval (±20% for simple model)
    const variance = 0.2 * averageSavings;
    
    forecast.push({
      month: `${year}-${String(month).padStart(2, '0')}`,
      predicted: Math.round(averageSavings * 100) / 100,
      confidence: {
        lower: Math.round((averageSavings - variance) * 100) / 100,
        upper: Math.round((averageSavings + variance) * 100) / 100,
      },
    });
  }

  return {
    method: 'moving_average',
    forecast,
  };
}

/**
 * Linear Regression Forecasting
 * Fits a trend line to historical data and projects it forward
 * Uses least squares method for line fitting
 * 
 * @param historicalData - Array of monthly financial data
 * @param periods - Number of periods to forecast (default: 6 months)
 * @returns Forecast result with predicted values and accuracy metric
 */
export function linearRegressionForecast(
  historicalData: MonthlyTrend[],
  periods: number = 6
): ForecastResult {
  if (historicalData.length < 2) {
    throw new Error('Insufficient data for linear regression. Need at least 2 months of history.');
  }

  // Sort data by date
  const sortedData = [...historicalData].sort((a, b) => {
    const dateA = new Date(a.year, a.month - 1);
    const dateB = new Date(b.year, b.month - 1);
    return dateA.getTime() - dateB.getTime();
  });

  // Convert dates to numeric x values (months since start)
  const dataPoints = sortedData.map((item, index) => ({
    x: index,
    y: item.savings,
    date: item,
  }));

  // Calculate linear regression using least squares method
  const n = dataPoints.length;
  const sumX = dataPoints.reduce((sum, p) => sum + p.x, 0);
  const sumY = dataPoints.reduce((sum, p) => sum + p.y, 0);
  const sumXY = dataPoints.reduce((sum, p) => sum + p.x * p.y, 0);
  const sumX2 = dataPoints.reduce((sum, p) => sum + p.x * p.x, 0);

  // Calculate slope (m) and intercept (b) for y = mx + b
  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  // Calculate R² (coefficient of determination) for accuracy
  const meanY = sumY / n;
  const ssTotal = dataPoints.reduce((sum, p) => sum + Math.pow(p.y - meanY, 2), 0);
  const ssResidual = dataPoints.reduce((sum, p) => {
    const predicted = slope * p.x + intercept;
    return sum + Math.pow(p.y - predicted, 2);
  }, 0);
  const rSquared = 1 - (ssResidual / ssTotal);

  // Generate forecast
  const forecast: ForecastDataPoint[] = [];

  // Add historical data with fitted values
  dataPoints.forEach((point) => {
    const predicted = slope * point.x + intercept;
    forecast.push({
      month: `${point.date.year}-${String(point.date.month).padStart(2, '0')}`,
      actual: point.y,
      predicted: Math.round(predicted * 100) / 100,
    });
  });

  // Add future predictions
  const lastDate = new Date(sortedData[sortedData.length - 1].year, sortedData[sortedData.length - 1].month - 1);
  
  for (let i = 1; i <= periods; i++) {
    const futureDate = new Date(lastDate);
    futureDate.setMonth(futureDate.getMonth() + i);
    
    const year = futureDate.getFullYear();
    const month = futureDate.getMonth() + 1;
    const x = n + i - 1;
    
    const predicted = slope * x + intercept;
    
    // Calculate confidence interval based on residual standard error
    const residualStdError = Math.sqrt(ssResidual / (n - 2));
    const margin = 1.96 * residualStdError; // 95% confidence interval
    
    forecast.push({
      month: `${year}-${String(month).padStart(2, '0')}`,
      predicted: Math.round(predicted * 100) / 100,
      confidence: {
        lower: Math.round((predicted - margin) * 100) / 100,
        upper: Math.round((predicted + margin) * 100) / 100,
      },
    });
  }

  return {
    method: 'linear_regression',
    forecast,
    accuracy: Math.round(rSquared * 100) / 100,
  };
}

/**
 * Automatic Forecast Selection
 * Chooses the best forecasting method based on data characteristics
 * 
 * @param historicalData - Array of monthly financial data
 * @param periods - Number of periods to forecast
 * @returns Best forecast result
 */
export function autoForecast(
  historicalData: MonthlyTrend[],
  periods: number = 6
): ForecastResult {
  if (historicalData.length < 2) {
    throw new Error('Insufficient data for forecasting. Need at least 2 months of history.');
  }

  // Use moving average if we have limited data
  if (historicalData.length <= 3) {
    return movingAverageForecast(historicalData, periods, historicalData.length);
  }

  // Try both methods and choose based on fit
  const maForecast = movingAverageForecast(historicalData, periods);
  const lrForecast = linearRegressionForecast(historicalData, periods);

  // If linear regression has good fit (R² > 0.5), use it
  if (lrForecast.accuracy && lrForecast.accuracy > 0.5) {
    return lrForecast;
  }

  // Otherwise, use moving average (more stable)
  return maForecast;
}

/**
 * Calculate savings rate (savings as percentage of income)
 * 
 * @param income - Total income
 * @param expenses - Total expenses
 * @returns Savings rate as percentage
 */
export function calculateSavingsRate(income: number, expenses: number): number {
  if (income === 0) return 0;
  const savings = income - expenses;
  return Math.round((savings / income) * 100 * 100) / 100;
}

/**
 * Detect trend direction in time series data
 * 
 * @param data - Array of monthly trends
 * @returns 'increasing', 'decreasing', or 'stable'
 */
export function detectTrend(data: MonthlyTrend[]): 'increasing' | 'decreasing' | 'stable' {
  if (data.length < 2) return 'stable';

  const sortedData = [...data].sort((a, b) => {
    const dateA = new Date(a.year, a.month - 1);
    const dateB = new Date(b.year, b.month - 1);
    return dateA.getTime() - dateB.getTime();
  });

  const firstHalf = sortedData.slice(0, Math.floor(sortedData.length / 2));
  const secondHalf = sortedData.slice(Math.floor(sortedData.length / 2));

  const firstAvg = firstHalf.reduce((sum, item) => sum + item.savings, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((sum, item) => sum + item.savings, 0) / secondHalf.length;

  const percentChange = ((secondAvg - firstAvg) / Math.abs(firstAvg)) * 100;

  if (percentChange > 10) return 'increasing';
  if (percentChange < -10) return 'decreasing';
  return 'stable';
}

/**
 * Calculate projected savings at a future date
 * 
 * @param currentSavings - Current total savings
 * @param monthlyContribution - Expected monthly savings
 * @param months - Number of months to project
 * @param annualGrowthRate - Optional growth rate (e.g., 0.05 for 5%)
 * @returns Projected savings amount
 */
export function projectSavings(
  currentSavings: number,
  monthlyContribution: number,
  months: number,
  annualGrowthRate: number = 0
): number {
  if (annualGrowthRate === 0) {
    // Simple projection without growth
    return currentSavings + (monthlyContribution * months);
  }

  // Compound growth projection
  const monthlyRate = annualGrowthRate / 12;
  let projected = currentSavings;

  for (let i = 0; i < months; i++) {
    projected = (projected + monthlyContribution) * (1 + monthlyRate);
  }

  return Math.round(projected * 100) / 100;
}
