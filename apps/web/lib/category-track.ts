const publicApiBase =
  (process.env.NEXT_PUBLIC_API_URL || "/api").trim().replace(/\/+$/, "") ||
  "/api";

export function trackCategoryClick(slug: string): void {
  if (typeof window === "undefined" || !slug) return;
  const url = `${publicApiBase}/marketplace/categories/${encodeURIComponent(slug)}/click`;
  void fetch(url, {
    method: "POST",
    credentials: "include",
    keepalive: true,
    headers: { Accept: "application/json" },
  }).catch(() => undefined);
}
