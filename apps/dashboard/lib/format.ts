/** Dates always show India Standard Time, whatever the viewer's device zone. */
export const DISPLAY_TIME_ZONE = "Asia/Kolkata";

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

export const formatCurrency = (value: number): string =>
  `₹${inr.format(Math.round(value))}`;

export const formatNumber = (value: number): string => inr.format(value);

export const formatChange = (change: number): string =>
  `${change >= 0 ? "+" : ""}${change.toFixed(1)}%`;

export const titleCase = (value: string): string =>
  value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();

export const orderStatusLabel = (
  status: string,
  cancelledBy?: "SELLER" | "BUYER" | null,
): string => {
  if (status.toUpperCase() === "CANCELLED") {
    if (cancelledBy === "SELLER") return "Cancelled by seller";
    if (cancelledBy === "BUYER") return "Cancelled by buyer";
  }
  return titleCase(status);
};

export const getInitials = (name: string): string => {
  const initials = name
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
  return initials || "?";
};

export const formatDate = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: DISPLAY_TIME_ZONE,
  });
};

export const formatDateTime = (iso: string): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: DISPLAY_TIME_ZONE,
  });
};

export const formatRelativeTime = (iso: string): string => {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return "";

  const diff = Math.max(0, Date.now() - then);
  const min = Math.floor(diff / 60000);
  if (min < 1) return "just now";
  if (min < 60) return `${min}m ago`;
  const hours = Math.floor(min / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
};
