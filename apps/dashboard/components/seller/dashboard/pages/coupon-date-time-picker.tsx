"use client";

import { useEffect, useState } from "react";
import { CalendarDays, Clock3 } from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatDateTime } from "@/lib/format";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const istParts = (date: Date) => {
  const shifted = new Date(date.getTime() + IST_OFFSET_MS);
  return {
    year: shifted.getUTCFullYear(),
    month: shifted.getUTCMonth(),
    day: shifted.getUTCDate(),
    hour: shifted.getUTCHours(),
    minute: shifted.getUTCMinutes(),
  };
};

const istDate = (
  year: number,
  month: number,
  day: number,
  hour: number,
  minute: number,
) =>
  new Date(
    Date.UTC(year, month, day, hour, minute, 0, 0) - IST_OFFSET_MS,
  );

const parseTime = (value: string) => {
  const [hour, minute] = value.split(":").map(Number);
  if (!Number.isInteger(hour) || !Number.isInteger(minute)) return null;
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59) return null;
  return { hour, minute };
};

const timeText = (date: Date | null, fallback: string) => {
  if (!date) return fallback;
  const parts = istParts(date);
  return `${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
};

const floorToMinute = (date: Date) =>
  new Date(Math.floor(date.getTime() / 60000) * 60000);

const sameDay = (left: Date, right: Date) =>
  left.getFullYear() === right.getFullYear() &&
  left.getMonth() === right.getMonth() &&
  left.getDate() === right.getDate();

interface CouponDateTimePickerProps {
  value: Date | null;
  onChange: (value: Date | null) => void;
  placeholder: string;
  defaultTime?: string;
  minDateTime?: Date;
}

export function CouponDateTimePicker({
  value,
  onChange,
  placeholder,
  defaultTime = "00:00",
  minDateTime,
}: CouponDateTimePickerProps) {
  const [open, setOpen] = useState(false);
  const [, setMinuteTick] = useState(0);

  useEffect(() => {
    if (!open) return;
    const timer = window.setInterval(
      () => setMinuteTick((tick) => tick + 1),
      30_000,
    );
    return () => window.clearInterval(timer);
  }, [open]);

  const currentMinute = floorToMinute(new Date());
  const minimum = minDateTime
    ? new Date(
        Math.max(
          currentMinute.getTime(),
          floorToMinute(minDateTime).getTime(),
        ),
      )
    : currentMinute;
  const minimumDay = new Date(
    istParts(minimum).year,
    istParts(minimum).month,
    istParts(minimum).day,
  );
  const selectedDate = value
    ? new Date(
        istParts(value).year,
        istParts(value).month,
        istParts(value).day,
      )
    : undefined;

  const minimumTime =
    selectedDate && sameDay(selectedDate, minimumDay)
      ? timeText(minimum, "00:00")
      : undefined;

  const handleDateSelect = (day: Date | undefined) => {
    if (!day) return;
    const current = value ? istParts(value) : null;
    const time = parseTime(current ? timeText(value, defaultTime) : defaultTime);
    if (!time) return;
    const candidate = istDate(
      day.getFullYear(),
      day.getMonth(),
      day.getDate(),
      time.hour,
      time.minute,
    );
    onChange(candidate.getTime() < minimum.getTime() ? minimum : candidate);
  };

  const handleTimeChange = (next: string) => {
    if (!value) return;
    const time = parseTime(next);
    if (!time) return;
    const parts = istParts(value);
    const candidate = istDate(
      parts.year,
      parts.month,
      parts.day,
      time.hour,
      time.minute,
    );
    onChange(candidate.getTime() < minimum.getTime() ? minimum : candidate);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button
            type="button"
            variant="outline"
            title={
              value ? `${formatDateTime(value.toISOString())} IST` : placeholder
            }
            className="h-9 w-full min-w-0 justify-start gap-2 px-3 font-normal"
          />
        }
      >
        <CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />
        <span className="truncate text-xs">
          {value ? `${formatDateTime(value.toISOString())} IST` : placeholder}
        </span>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-0">
        <Calendar
          mode="single"
          selected={selectedDate}
          onSelect={handleDateSelect}
          defaultMonth={selectedDate}
          numberOfMonths={1}
          disabled={{ before: minimumDay }}
          autoFocus
        />
        <div className="flex items-center gap-2 border-t border-border p-2">
          <Clock3 className="h-3.5 w-3.5 text-muted-foreground" />
          <Input
            type="time"
            value={timeText(value, defaultTime)}
            onChange={(event) => handleTimeChange(event.target.value)}
            disabled={!value}
            min={minimumTime}
            className="h-7 w-24 text-xs"
            aria-label="Time in India Standard Time"
          />
          <span className="text-[10px] text-muted-foreground">IST</span>
          <div className="ml-auto flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                onChange(null);
                setOpen(false);
              }}
            >
              Clear
            </Button>
            <Button type="button" size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
