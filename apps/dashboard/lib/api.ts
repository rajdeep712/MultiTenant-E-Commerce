import axios from "axios";
import { useAuthStore } from "@/stores/auth-store";
import { useDashboard } from "@/stores/dashboard-store";

export const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || "https://marketly.local/api",
  withCredentials: true,
});

api.interceptors.request.use((config) => {
  const activeStore = useDashboard.getState().activeStore;
  if (!activeStore) return config;

  const headers = config.headers as
    | (Record<string, unknown> & { get?: (name: string) => unknown })
    | undefined;
  const explicitStore =
    typeof headers?.get === "function"
      ? headers.get("x-store-id")
      : headers?.["x-store-id"] ?? headers?.["X-Store-Id"];

  if (!explicitStore) {
    config.headers = config.headers ?? {};
    (config.headers as Record<string, string>)["x-store-id"] = activeStore;
  }
  return config;
});

let isRefreshing = false;
let failedQueue: any[] = [];

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/register") ||
      originalRequest.url?.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
    }

    // A saved store id can belong to an earlier account or a deleted store.
    // Drop it once and retry, so the guard falls back to a store the user owns.
    if (
      error.response?.status === 403 &&
      error.response?.data?.errorCode === "STORE_ACCESS_DENIED" &&
      !originalRequest._storeRetry
    ) {
      originalRequest._storeRetry = true;

      const sentStoreId = (
        originalRequest.headers as Record<string, unknown> | undefined
      )?.["x-store-id"];
      const dashboard = useDashboard.getState();
      if (!dashboard.activeStore || dashboard.activeStore === sentStoreId) {
        dashboard.setActiveStore("");
      }

      if (originalRequest.headers) {
        delete (originalRequest.headers as Record<string, unknown>)[
          "x-store-id"
        ];
      }

      return api(originalRequest);
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(() => {
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        useAuthStore.setState((state) => ({ ...state, isLoading: true }));

        const res = await api.post("/auth/refresh");
        if (res.data.success) {
          useAuthStore.getState().setUser({
            id: res.data.data.id,
            name: res.data.data.name,
            email: res.data.data.email,
            phone: res.data.data.phone || null,
            avatar: res.data.data.avatar,
            platformRole: res.data.data.platformRole,
            createdAt: res.data.data.createdAt,
            own_dashboard: res.data.data.own_dashboard || false,
            onboardingStatus: res.data.data.onboardingStatus || null,
          });
          processQueue(null);

          if (originalRequest.url?.includes("/auth/me")) {
            return res;
          }

          return api(originalRequest);
        } else {
          processQueue(new Error("Refresh failed"));
          useAuthStore.getState().clearUser();
          return Promise.reject(new Error(res.data.message || "Refresh failed"));
        }
      } catch (refreshError) {
        processQueue(refreshError);
        useAuthStore.getState().clearUser();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
