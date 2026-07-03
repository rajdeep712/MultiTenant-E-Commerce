'use client';

import { useEffect } from 'react';
import { useDashboard } from '@/stores/dashboard-store';

export function DashboardThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme, accentColor } = useDashboard();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.setAttribute('data-dashboard', theme);
  }, [theme]);

  return (
    <div data-dashboard={theme} style={{
      '--accent': accentColor,
      '--accent-foreground': '#ffffff',
      '--chart-1': accentColor,
    } as React.CSSProperties}>
      {children}
    </div>
  );
}
