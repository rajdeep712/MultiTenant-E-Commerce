import axios from "axios";
import { useAuthStore } from "@/stores/auth-store";

const publicApiBase =
  (process.env.NEXT_PUBLIC_API_URL || "/api").trim().replace(/\/+$/, "") ||
  "/api";

export const api = axios.create({
  baseURL: publicApiBase,
  withCredentials: true,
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

    // Avoid infinite loop if the request is login, register, or refresh itself
    if (
      originalRequest.url?.includes("/auth/login") ||
      originalRequest.url?.includes("/auth/register") ||
      originalRequest.url?.includes("/auth/refresh")
    ) {
      return Promise.reject(error);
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
          // Update auth store with refreshed user data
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
          // Refresh returned HTTP 200 but success:false — still a failure.
          // Must clear the store here or isLoading stays true forever.
          processQueue(new Error("Refresh failed"));
          useAuthStore.getState().clearUser();
          return Promise.reject(new Error(res.data.message || "Refresh failed"));
        }
      } catch (refreshError) {
        processQueue(refreshError);

        // Clear auth store user state
        useAuthStore.getState().clearUser();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
