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
import {
  formatRangeLabel,
  presetToRange,
  RANGE_PRESETS,
  type AnalyticsDateRange,
} from "@/lib/analytics-range";

interface DateRangePickerProps {
  value: AnalyticsDateRange;
  onChange: (range: AnalyticsDateRange) => void;
}

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<DateRange | undefined>(
    value ? { from: value.from, to: value.to } : undefined,
  );

  const openWithDraft = (next: boolean) => {
    setOpen(next);
    if (next) {
      setDraft(value ? { from: value.from, to: value.to } : undefined);
    }
  };

  const applyPreset = (days: number | null) => {
    const range = presetToRange(days);
    onChange(range);
    setDraft(range ? { from: range.from, to: range.to } : undefined);
    setOpen(false);
  };

  const canApply = Boolean(draft?.from && draft?.to);

  // Days after today have no data, so they cannot be picked.
  const blockFutureDates = { after: endOfDay(new Date()) };

  return (
    <Popover open={open} onOpenChange={openWithDraft}>
      <PopoverTrigger render={<Button variant="outline" size="sm" />}>
        <CalendarDays className="h-3.5 w-3.5" />
        <span className="text-xs font-medium">{formatRangeLabel(value)}</span>
        <ChevronDown className="h-3.5 w-3.5 opacity-60" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-auto p-0">
        <div className="flex flex-col sm:flex-row">
          <div className="flex flex-row flex-wrap gap-1 border-b border-border p-2 sm:flex-col sm:border-b-0 sm:border-r">
            {RANGE_PRESETS.map((preset) => (
              <Button
                key={preset.label}
                variant="ghost"
                size="sm"
                className="justify-start text-xs"
                onClick={() => applyPreset(preset.days)}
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
              disabled={blockFutureDates}
              defaultMonth={draft?.from ?? value?.from}
              numberOfMonths={1}
              autoFocus
            />
          </div>
        </div>
        <div className="flex items-center justify-between gap-2 border-t border-border p-2">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              onChange(null);
              setDraft(undefined);
              setOpen(false);
            }}
          >
            All time
          </Button>
          <Button
            size="sm"
            disabled={!canApply}
            onClick={() => {
              if (draft?.from && draft?.to) {
                onChange({ from: draft.from, to: draft.to });
                setOpen(false);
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
