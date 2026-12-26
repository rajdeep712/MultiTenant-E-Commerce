export interface AnalyticsWindowMeta {
  minDate: string;
  maxDate: string;
  defaultStart: string;
  defaultEnd: string;
  today: string;
  verifiedAt: string;
  historyDays: number;
  rollingDays: number;
  timeZone: string;
  isCappedByVerification: boolean;
  isCappedByRollingWindow: boolean;
  effectiveStartAt: string;
}

/** Selected analytics window as IST date keys. `null` means all available history. */
export type AnalyticsDateRange = { from: string; to: string } | null;

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const DATE_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const addDaysToDateKey = (key: string, days: number): string => {
  const date = new Date(`${key}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export const formatDateKeyLabel = (key: string): string => {
  if (!DATE_KEY_PATTERN.test(key)) return key;
  const [year, month, day] = key.split("-").map(Number);
  const monthLabel = MONTHS[month - 1];
  if (!monthLabel) return key;
  return `${day} ${monthLabel} ${year}`;
};

/** Builds the `?start=YYYY-MM-DD&end=YYYY-MM-DD` query suffix, "" for all available history. */
export const buildRangeQuery = (range: AnalyticsDateRange): string => {
  if (!range) return "";
  return `?start=${encodeURIComponent(range.from)}&end=${encodeURIComponent(range.to)}`;
};

export const formatRangeLabel = (
  range: AnalyticsDateRange,
  windowMeta?: AnalyticsWindowMeta | null,
): string => {
  if (range) {
    return `${formatDateKeyLabel(range.from)} – ${formatDateKeyLabel(range.to)}`;
  }

  if (!windowMeta) return "Loading period...";
  if (windowMeta.historyDays >= windowMeta.rollingDays) {
    return "Last 12 months";
  }
  return `${formatDateKeyLabel(windowMeta.defaultStart)} – ${formatDateKeyLabel(windowMeta.defaultEnd)}`;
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

export const analyticsPresetsForWindow = (
  windowMeta: AnalyticsWindowMeta | null,
): Array<RangePreset & { disabled: boolean }> =>
  RANGE_PRESETS.filter(
    (preset) =>
      preset.days !== 365 ||
      !windowMeta ||
      windowMeta.historyDays >= windowMeta.rollingDays,
  ).map((preset) => ({
    ...preset,
    disabled:
      !windowMeta ||
      (preset.days !== null && preset.days > windowMeta.historyDays),
  }));

export const presetToRange = (
  days: number | null,
  windowMeta?: AnalyticsWindowMeta | null,
): AnalyticsDateRange => {
  if (days === null) return null;
  if (!windowMeta) return null;

  const availableDays =
    days === windowMeta.rollingDays
      ? windowMeta.historyDays
      : Math.min(days, windowMeta.historyDays);
  if (availableDays < 1) return null;

  const to = windowMeta.maxDate;
  const from = addDaysToDateKey(to, -(availableDays - 1));
  return { from: from < windowMeta.minDate ? windowMeta.minDate : from, to };
};

export const dateKeyToLocalDate = (key: string): Date | undefined => {
  if (!DATE_KEY_PATTERN.test(key)) return undefined;
  const [year, month, day] = key.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  return Number.isNaN(date.getTime()) ? undefined : date;
};

export const localDateToDateKey = (date: Date): string => {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
};
