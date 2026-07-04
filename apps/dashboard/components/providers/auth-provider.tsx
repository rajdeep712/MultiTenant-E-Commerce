"use client";

import { useEffect } from "react";
import { useAuthStore } from "@/stores/auth-store";
import { api } from "@/lib/api";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { setUser, clearUser } = useAuthStore();

  useEffect(() => {
    (async () => {
      try {
        const res = await api.get("/auth/me");

        const data = res.data.data;

        if (!data?.refresh) {
          setUser({
            id: data.id,
            name: data.name,
            email: data.email,
            phone: data.phone ?? null,
            avatar: data.avatar ?? null,
            platformRole: data.platformRole,
            createdAt: data.createdAt,
            own_dashboard: data.own_dashboard ?? false,
            onboardingStatus: data.onboardingStatus ?? null,
          });
        }
      } catch {
        clearUser();
      }
    })();
  }, [setUser, clearUser]);

  return <>{children}</>;
}
