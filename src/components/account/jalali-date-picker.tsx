"use client";

import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { toFaDigits } from "@/lib/format";

type Props = {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
};

const partsFormatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", {
  year: "numeric",
  month: "numeric",
  day: "numeric",
  timeZone: "Asia/Tehran",
});
const fullDateFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  dateStyle: "full",
  timeZone: "Asia/Tehran",
});
const monthFormatter = new Intl.DateTimeFormat("fa-IR-u-ca-persian", {
  month: "long",
  timeZone: "Asia/Tehran",
});
const weekdayLabels = ["ش", "ی", "د", "س", "چ", "پ", "ج"];

function jalaliParts(date: Date) {
  const values = Object.fromEntries(
    partsFormatter.formatToParts(date).map((part) => [part.type, part.value])
  );
  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
  };
}

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function getJalaliMonthDates(year: number, month: number): Date[] {
  // A Jalali year starts around March 20/21 of Gregorian year (year + 621).
  // Scanning a full Gregorian year avoids hand-maintained leap-year tables.
  const scanStart = new Date(Date.UTC(year + 621, 2, 15, 12));
  const result: Date[] = [];

  for (let offset = 0; offset < 370; offset += 1) {
    const date = new Date(scanStart.getTime() + offset * 86_400_000);
    const parts = jalaliParts(date);
    if (parts.year === year && parts.month === month) {
      result.push(date);
    } else if (result.length > 0) {
      break;
    }
  }

  return result;
}

function getTodayIsoInTehran() {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const values = Object.fromEntries(today.map((part) => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}

export function JalaliDatePicker({ value, onChange, disabled }: Props) {
  const selectedDate = value ? new Date(`${value}T12:00:00.000Z`) : new Date();
  const selectedParts = jalaliParts(selectedDate);
  const [open, setOpen] = useState(false);
  const [year, setYear] = useState(selectedParts.year);
  const [month, setMonth] = useState(selectedParts.month);

  const dates = useMemo(() => getJalaliMonthDates(year, month), [year, month]);
  const firstDayOffset = dates.length > 0 ? (dates[0].getUTCDay() + 1) % 7 : 0;
  const monthTitle = dates.length
    ? `${monthFormatter.format(dates[0])} ${toFaDigits(year)}`
    : toFaDigits(year);

  function moveMonth(direction: -1 | 1) {
    const nextMonth = month + direction;
    if (nextMonth < 1) {
      setMonth(12);
      setYear((current) => current - 1);
    } else if (nextMonth > 12) {
      setMonth(1);
      setYear((current) => current + 1);
    } else {
      setMonth(nextMonth);
    }
  }

  function choose(date: Date) {
    onChange(isoDate(date));
    setOpen(false);
  }

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) {
          const current = value ? new Date(`${value}T12:00:00.000Z`) : new Date();
          const currentParts = jalaliParts(current);
          setYear(currentParts.year);
          setMonth(currentParts.month);
        }
        setOpen(nextOpen);
      }}
    >
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className="h-11 w-full justify-between gap-2 font-normal"
          aria-label="انتخاب تاریخ ارسال به شمسی"
        >
          <span className="flex items-center gap-2">
            <CalendarDays className="size-4 text-primary" aria-hidden />
            {value ? fullDateFormatter.format(selectedDate) : "انتخاب تاریخ ارسال"}
          </span>
          <ChevronLeft className="size-4 text-muted-foreground" aria-hidden />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" dir="rtl" className="w-[286px] p-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => moveMonth(-1)}
            aria-label="ماه قبل"
          >
            <ChevronRight className="size-4" aria-hidden />
          </Button>
          <p className="text-sm font-bold">{monthTitle}</p>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => moveMonth(1)}
            aria-label="ماه بعد"
          >
            <ChevronLeft className="size-4" aria-hidden />
          </Button>
        </div>

        <div className="mb-1 grid grid-cols-7 gap-1">
          {weekdayLabels.map((label, index) => (
            <span
              key={index}
              className="grid h-8 place-items-center text-xs font-semibold text-muted-foreground"
            >
              {label}
            </span>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDayOffset }, (_, index) => (
            <span key={`empty-${index}`} className="h-8" aria-hidden />
          ))}
          {dates.map((date) => {
            const iso = isoDate(date);
            const isSelected = iso === value;
            const isToday = iso === getTodayIsoInTehran();
            const day = jalaliParts(date).day;
            return (
              <button
                key={iso}
                type="button"
                onClick={() => choose(date)}
                aria-pressed={isSelected}
                aria-label={fullDateFormatter.format(date)}
                className={`grid h-8 place-items-center rounded-lg text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  isSelected
                    ? "bg-primary font-bold text-primary-foreground shadow-sm"
                    : isToday
                      ? "border border-primary/40 bg-primary/5 font-semibold text-primary"
                      : "hover:bg-accent"
                }`}
              >
                {toFaDigits(day)}
              </button>
            );
          })}
        </div>

        <div className="mt-3 flex items-center justify-between border-t pt-2">
          <span className="text-xs text-muted-foreground">تقویم هجری شمسی</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-8 px-2 text-xs"
            onClick={() => {
              const today = getTodayIsoInTehran();
              onChange(today);
              const todayParts = jalaliParts(new Date(`${today}T12:00:00.000Z`));
              setYear(todayParts.year);
              setMonth(todayParts.month);
              setOpen(false);
            }}
          >
            امروز
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
