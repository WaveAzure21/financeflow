// lib/types/database.ts

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      transactions: {
        Row: {
          id: string
          user_id: string
          type: string
          amount: number
          category: string
          description: string | null
          date: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          amount: number
          category: string
          description?: string | null
          date: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          amount?: number
          category?: string
          description?: string | null
          date?: string
          created_at?: string
        }
      }
      budgets: {
        Row: {
          id: string
          user_id: string
          category: string
          monthly_limit: number
          month: number
          year: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          category: string
          monthly_limit: number
          month: number
          year: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          category?: string
          monthly_limit?: number
          month?: number
          year?: number
          created_at?: string
        }
      }
      user_preferences: {
        Row: {
          id: string
          user_id: string
          currency: string
          theme: string
          avatar_url: string | null
          default_categories: string[] | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          currency?: string
          theme?: string
          avatar_url?: string | null
          default_categories?: string[] | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          currency?: string
          theme?: string
          avatar_url?: string | null
          default_categories?: string[] | null
          created_at?: string
        }
      }
      monthly_summaries: {
        Row: {
          id: string
          user_id: string
          year: number
          month: number
          total_income: number
          total_expenses: number
          net_savings: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          year: number
          month: number
          total_income?: number
          total_expenses?: number
          net_savings?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          year?: number
          month?: number
          total_income?: number
          total_expenses?: number
          net_savings?: number
          created_at?: string
          updated_at?: string
        }
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
  }
}

// Helper types
export type Transaction = Database['public']['Tables']['transactions']['Row']
export type Budget = Database['public']['Tables']['budgets']['Row']
export type UserPreferences = Database['public']['Tables']['user_preferences']['Row']
export type MonthlySummary = Database['public']['Tables']['monthly_summaries']['Row']

export type TransactionInsert = Database['public']['Tables']['transactions']['Insert']
export type BudgetInsert = Database['public']['Tables']['budgets']['Insert']
export type UserPreferencesInsert = Database['public']['Tables']['user_preferences']['Insert']
export type MonthlySummaryInsert = Database['public']['Tables']['monthly_summaries']['Insert']

export type TransactionUpdate = Database['public']['Tables']['transactions']['Update']
export type BudgetUpdate = Database['public']['Tables']['budgets']['Update']
export type UserPreferencesUpdate = Database['public']['Tables']['user_preferences']['Update']
export type MonthlySummaryUpdate = Database['public']['Tables']['monthly_summaries']['Update']

// Additional helper types
export type TransactionType = 'income' | 'expense'

export interface TransactionInput {
  type: TransactionType
  amount: number
  category: string
  description?: string
  date: string
}

export interface BudgetInput {
  category: string
  monthly_limit: number
  month: number
  year: number
}

// Analytics types
export interface CategorySpending {
  category: string
  amount: number
  percentage: number
  transaction_count: number
}

export interface MonthlyTrend {
  year: number
  month: number
  date: string
  income: number
  expenses: number
  savings: number
}

// Forecast types
export interface ForecastDataPoint {
  month: string
  actual?: number
  predicted: number
  confidence?: {
    lower: number
    upper: number
  }
}

export interface ForecastResult {
  method: 'moving_average' | 'linear_regression'
  forecast: ForecastDataPoint[]
  accuracy?: number
}