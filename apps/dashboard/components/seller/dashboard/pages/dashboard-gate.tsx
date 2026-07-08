"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { LoadingSplash } from "@/components/seller/dashboard/loading-splash";

const WEB_URL = process.env.NEXT_PUBLIC_WEB_URL || "https://marketly.local";

export function DashboardGate({ children }: { children: React.ReactNode }) {
  const { user, isLoading, isAuthenticated } = useAuthStore();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (isLoading) return;

    if (!isAuthenticated || !user?.own_dashboard) {
      window.location.href = user ? WEB_URL : `${WEB_URL}/login`;
      return;
    }

    setReady(true);
  }, [isLoading, isAuthenticated, user]);

  if (!ready) return <LoadingSplash />;

  return <>{children}</>;
}
