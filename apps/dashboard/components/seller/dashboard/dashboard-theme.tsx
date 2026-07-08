'use client';

import { useEffect } from 'react';
import { useDashboard } from '@/stores/dashboard-store';

export function DashboardThemeProvider({ children }: { children: React.ReactNode }) {
  const { theme } = useDashboard();

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return <>{children}</>;
}
