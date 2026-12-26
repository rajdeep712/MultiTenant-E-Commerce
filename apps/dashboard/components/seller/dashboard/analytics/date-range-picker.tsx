"use client";

import { useState } from "react";
import { endOfDay } from "date-fns";
import type { DateRange } from "react-day-picker";
import { CalendarDays, ChevronDown } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { useAnalyticsWindow } from "@/hooks/use-analytics-window";
import {
  analyticsPresetsForWindow,
  dateKeyToLocalDate,
  formatRangeLabel,
  localDateToDateKey,
  presetToRange,
  type AnalyticsDateRange,
} from "@/lib/analytics-range";

interface DateRangePickerProps {
  value: AnalyticsDateRange;
  onChange: (range: AnalyticsDateRange) => void;
}

const toDraft = (range: AnalyticsDateRange): DateRange | undefined => {
  if (!range) return undefined;
  const from = dateKeyToLocalDate(range.from);
  const to = dateKeyToLocalDate(range.to);
  return from && to ? { from, to } : undefined;
};

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const { data: windowMeta } = useAnalyticsWindow();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>(() =>
    toDraft(value),
  );

  const openWithDraft = (next: boolean) => {
    setOpen(next);
    if (next) {
      const effectiveDraft =
        value ??
        (windowMeta
          ? {
              from: windowMeta.defaultStart,
              to: windowMeta.defaultEnd,
            }
          : null);
      setDraft(toDraft(effectiveDraft));
    }
  };

  const applyRange = (range: AnalyticsDateRange) => {
    onChange(range);
    const effectiveDraft =
      range ??
      (windowMeta
        ? { from: windowMeta.defaultStart, to: windowMeta.defaultEnd }
        : null);
    setDraft(toDraft(effectiveDraft));
    setOpen(false);
  };

  const draftFromKey = draft?.from ? localDateToDateKey(draft.from) : null;
  const draftToKey = draft?.to ? localDateToDateKey(draft.to) : null;
  const canApply = Boolean(
    windowMeta &&
      draftFromKey &&
      draftToKey &&
      draftFromKey >= windowMeta.minDate &&
      draftToKey <= windowMeta.maxDate &&
      draftFromKey <= draftToKey,
  );

  const minDay = windowMeta
    ? dateKeyToLocalDate(windowMeta.minDate)
    : undefined;
  const maxDay = windowMeta
    ? dateKeyToLocalDate(windowMeta.maxDate)
    : undefined;
  const disabled =
    minDay && maxDay
      ? { before: minDay, after: maxDay }
      : { after: endOfDay(new Date()) };

  const presets = analyticsPresetsForWindow(windowMeta);
  const defaultDraft = toDraft(
    windowMeta
      ? { from: windowMeta.defaultStart, to: windowMeta.defaultEnd }
      : null,
  );

  return (
    <Popover open={open} onOpenChange={openWithDraft}>
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>
        <CalendarDays className="h-3.5 w-3.5" />
        <span className="text-xs font-medium">
          {formatRangeLabel(value, windowMeta)}
        </span>
        <ChevronDown className="h-3.5 w-3.5 opacity-60" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-row flex-wrap gap-1 border-b border-border p-2 sm:flex-col sm:border-b-0 sm:border-r">
            {presets.map((preset) => (
              <Button
                key={preset.label}
                variant="ghost"
                size="sm"
                disabled={preset.disabled}
                className="justify-start text-xs"
                onClick={() => applyRange(presetToRange(preset.days, windowMeta))}
              >
                {preset.label}
              </Button>
            ))}
          </div>
          <div className="p-1">
            <Calendar
              mode="range"
              selected={draft}
              onSelect={setDraft}
              disabled={disabled}
              defaultMonth={
                draft?.from ??
                defaultDraft?.from ??
                dateKeyToLocalDate(windowMeta?.defaultStart ?? "")
              }
              numberOfMonths={1}
              autoFocus
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border p-2">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-medium text-foreground">
              {formatRangeLabel(value, windowMeta)}
            </p>
            <p className="text-[10px] text-muted-foreground">
              {windowMeta
                ? `IST · history capped at ${windowMeta.rollingDays} days`
                : "Loading available dates..."}
            </p>
          </div>
          <Button
            size="sm"
            disabled={!canApply}
            onClick={() => {
              if (draftFromKey && draftToKey) {
                applyRange({ from: draftFromKey, to: draftToKey });
              }
            }}
          >
            Apply
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
