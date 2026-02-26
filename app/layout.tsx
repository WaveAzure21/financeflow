// app/layout.tsx
'use client';

import { useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import './globals.css';

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  useEffect(() => {
    loadThemePreference();
  }, []);

  const loadThemePreference = async () => {
    try {
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        // Not logged in, check localStorage for theme
        const savedTheme = localStorage.getItem('theme');
        if (savedTheme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
        return;
      }

      // User is logged in, load from database
      const { data: rawPrefs } = await supabase
  .from('user_preferences')
  .select('theme')
  .eq('user_id', user.id)
  .maybeSingle();

const prefs = rawPrefs as { theme?: string } | null;

      const theme = prefs?.theme || 'light';
      
      // Apply theme
      if (theme === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
      
      // Also save to localStorage as backup
      localStorage.setItem('theme', theme);
    } catch (error) {
      console.error('Error loading theme:', error);
      // Fallback to localStorage
      const savedTheme = localStorage.getItem('theme');
      if (savedTheme === 'dark') {
        document.documentElement.classList.add('dark');
      }
    }
  };

  return (
    <html lang="en">
      <head>
        <title>FinanceFlow - Smart Financial Management</title>
        <meta name="description" content="Track expenses, set budgets, and forecast your financial future" />
      </head>
      <body>{children}</body>
    </html>
  );
}
