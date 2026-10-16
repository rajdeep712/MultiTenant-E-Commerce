import { format } from "date-fns";

/** Selected analytics window. `null` means "all time". */
export type AnalyticsDateRange = { from: Date; to: Date } | null;

/** Builds the `?start=YYYY-MM-DD&end=YYYY-MM-DD` query suffix, "" for all time. */
export const buildRangeQuery = (range: AnalyticsDateRange): string => {
  if (!range) return "";
  return `?start=${format(range.from, "yyyy-MM-dd")}&end=${format(range.to, "yyyy-MM-dd")}`;
};

export const formatRangeLabel = (range: AnalyticsDateRange): string => {
  if (!range) return "All time";
  return `${format(range.from, "d MMM yyyy")} – ${format(range.to, "d MMM yyyy")}`;
};

export interface RangePreset {
  label: string;
  /** Number of trailing days, or null for all time. */
  days: number | null;
}

export const RANGE_PRESETS: RangePreset[] = [
  { label: "Last 7 days", days: 7 },
  { label: "Last 30 days", days: 30 },
  { label: "Last 90 days", days: 90 },
  { label: "Last 12 months", days: 365 },
  { label: "All time", days: null },
];

export const presetToRange = (days: number | null): AnalyticsDateRange => {
  if (days === null) return null;
  const to = new Date();
  const from = new Date();
  from.setDate(from.getDate() - (days - 1));
  return { from, to };
};
