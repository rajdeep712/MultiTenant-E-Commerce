"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type {
  DashboardNotification,
  NotificationFeed,
} from "@/lib/dashboard-types";
import { useDashboard } from "@/stores/dashboard-store";

const emptyFeed: NotificationFeed = { notifications: [], unreadCount: 0 };

const newestFirst = (a: DashboardNotification, b: DashboardNotification) =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

export function useNotifications() {
  const activeStore = useDashboard((state) => state.activeStore);
  const [feed, setFeed] = useState<NotificationFeed>(emptyFeed);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(false);
  const requestId = useRef(0);
  const pendingIds = useRef(new Set<string>());

  const load = useCallback(
    async (mode: "initial" | "refresh") => {
      const request = ++requestId.current;
      const storeId = activeStore;

      if (!storeId) {
        setFeed(emptyFeed);
        setLoading(false);
        setRefreshing(false);
        setError(false);
        return;
      }

      if (mode === "initial") setLoading(true);
      else setRefreshing(true);

      try {
        const res = await api.get("/dashboard/notifications");
        if (request !== requestId.current) return;
        setFeed(res.data.data as NotificationFeed);
        setError(false);
      } catch {
        if (request !== requestId.current) return;
        setError(true);
      } finally {
        if (request === requestId.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [activeStore],
  );

  useEffect(() => {
    void load("initial");

    return () => {
      requestId.current += 1;
    };
  }, [load]);

  const dismiss = useCallback(
    async (notification: DashboardNotification) => {
      if (pendingIds.current.has(notification.id)) return;
      pendingIds.current.add(notification.id);
      const storeAtCall = activeStore;

      setFeed((current) => {
        if (!current.notifications.some((row) => row.id === notification.id)) {
          return current;
        }
        return {
          notifications: current.notifications.filter(
            (row) => row.id !== notification.id,
          ),
          unreadCount: Math.max(0, current.unreadCount - 1),
        };
      });

      try {
        await api.patch(
          `/dashboard/notifications/${notification.id}/seen`,
        );
      } catch {
        if (useDashboard.getState().activeStore === storeAtCall) {
          setFeed((current) => {
            if (
              current.notifications.some((row) => row.id === notification.id)
            ) {
              return current;
            }
            return {
              notifications: [notification, ...current.notifications].sort(
                newestFirst,
              ),
              unreadCount: current.unreadCount + 1,
            };
          });
        }
      } finally {
        pendingIds.current.delete(notification.id);
      }
    },
    [activeStore],
  );

  const clearAll = useCallback(async () => {
    if (feed.unreadCount === 0) return;
    const storeAtCall = activeStore;
    const previous = feed;

    setFeed(emptyFeed);

    try {
      await api.patch("/dashboard/notifications/seen-all");
    } catch {
      if (useDashboard.getState().activeStore === storeAtCall) {
        setFeed(previous);
      }
    }
  }, [activeStore, feed]);

  const refresh = useCallback(() => void load("refresh"), [load]);

  return {
    notifications: feed.notifications,
    unreadCount: feed.unreadCount,
    loading,
    refreshing,
    error,
    refresh,
    dismiss,
    clearAll,
  };
}
