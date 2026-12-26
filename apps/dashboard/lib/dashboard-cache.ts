import { api } from "@/lib/api";

export type DashboardQueryPrimitive =
  | string
  | number
  | boolean
  | null
  | undefined;

export type DashboardQueryValue =
  | DashboardQueryPrimitive
  | DashboardQueryPrimitive[];

export type DashboardParams = Record<string, DashboardQueryValue>;

export interface FetchDashboardOptions {
  storeId?: string | null;
  params?: DashboardParams;
}

function normalizeDashboardPath(path: string, params?: DashboardParams) {
  const queryIndex = path.indexOf("?");
  const pathname = queryIndex === -1 ? path : path.slice(0, queryIndex);
  const rawQuery = queryIndex === -1 ? "" : path.slice(queryIndex + 1);
  const entries: Array<[string, string]> = [];

  new URLSearchParams(rawQuery).forEach((value, key) => {
    entries.push([key, value]);
  });

  if (params) {
    for (const [key, rawValue] of Object.entries(params)) {
      if (rawValue === null || rawValue === undefined) continue;
      const values = Array.isArray(rawValue) ? rawValue : [rawValue];
      for (const value of values) {
        if (value === null || value === undefined) continue;
        entries.push([key, String(value)]);
      }
    }
  }

  entries.sort(([aKey, aValue], [bKey, bValue]) => {
    if (aKey !== bKey) return aKey < bKey ? -1 : 1;
    if (aValue === bValue) return 0;
    return aValue < bValue ? -1 : 1;
  });

  const query = new URLSearchParams();
  for (const [key, value] of entries) {
    query.append(key, value);
  }
  const search = query.toString();

  return { pathname, suffix: search ? `?${search}` : "" };
}

export function isGlobalDashboardPath(path: string) {
  return normalizeDashboardPath(path).pathname === "/dashboard/stores";
}

export function dashboardStoreKey(
  storeId: string,
  path: string,
  params?: DashboardParams,
) {
  const { pathname, suffix } = normalizeDashboardPath(path, params);
  return `dashboard:store:${encodeURIComponent(storeId)}:${pathname}${suffix}`;
}

export function dashboardGlobalKey(path: string, params?: DashboardParams) {
  const { pathname, suffix } = normalizeDashboardPath(path, params);
  return `dashboard:global:${pathname}${suffix}`;
}

export function dashboardKey(
  storeId: string | null | undefined,
  path: string,
  params?: DashboardParams,
) {
  if (isGlobalDashboardPath(path)) {
    return dashboardGlobalKey(path, params);
  }
  return storeId ? dashboardStoreKey(storeId, path, params) : null;
}

export function dashboardStorePathMatcher(storeId: string, path: string) {
  const { pathname } = normalizeDashboardPath(path);
  const base = `dashboard:store:${encodeURIComponent(storeId)}:${pathname}`;
  return (key: string) => key === base || key.startsWith(`${base}?`);
}

export async function fetchDashboard<T>(
  path: string,
  options: FetchDashboardOptions = {},
) {
  const response = await api.get(path, {
    ...(options.params ? { params: options.params } : {}),
    ...(options.storeId
      ? { headers: { "x-store-id": options.storeId } }
      : {}),
  });
  return response.data.data as T;
}
