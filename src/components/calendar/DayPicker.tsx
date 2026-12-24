"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/Dialog";
import { PixelIcon } from "@/components/ui/PixelIcon";
import { addDays, formatDayKey, formatMonth, startOfWeek, weekdayOf, type DayKey } from "@/lib/time";

/** The first day of the month `months` away from the one `day` is in. */
function monthStart(day: DayKey, months = 0): DayKey {
  const [y, m] = day.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + months, 1));
  return date.toISOString().slice(0, 10) as DayKey;
}

/** A little picture for the season, by the month (northern hemisphere). */
function seasonOf(month: number): string {
  return month === 12 || month <= 2 ? "❄️" : month <= 5 ? "🌸" : month <= 8 ? "☀️" : "🍂";
}

/** Quick picks: today, tomorrow, the coming weekend, a week from today. */
export function quickDays(today: DayKey): { label: string; day: DayKey }[] {
  const weekday = weekdayOf(today); // 1 Monday … 7 Sunday
  const saturday = addDays(today, weekday === 7 ? 6 : 6 - weekday);
  return [
    { label: "Today", day: today },
    { label: "Tomorrow", day: addDays(today, 1) },
    { label: weekday >= 6 ? "Next weekend" : "This weekend", day: weekday === 6 ? addDays(today, 7) : saturday },
    { label: "Next week", day: addDays(today, 7) },
  ];
}

/**
 * A friendly day picker in the app's own style (instead of the browser's
 * plain one): quick picks, then a month of big day tiles, today in gold,
 * the chosen day in green, weekends tinted. Picking a day closes it.
 */
export function DayPicker({
  value,
  today,
  min,
  max,
  title = "Pick a day",
  onPick,
  onClose,
}: {
  value: DayKey;
  today: DayKey;
  min?: DayKey;
  max?: DayKey;
  title?: string;
  onPick: (day: DayKey) => void;
  onClose: () => void;
}) {
  const [month, setMonth] = useState<DayKey>(() => monthStart(value));
  const inRange = (day: DayKey) => (!min || day >= min) && (!max || day <= max);
  const first = startOfWeek(month);
  const days = Array.from({ length: 42 }, (_, i) => addDays(first, i));
  // Drop a last row that is all next month.
  const shown = days.slice(35).every((d) => d.slice(0, 7) !== month.slice(0, 7)) ? days.slice(0, 35) : days;
  const prev = monthStart(month, -1);
  const next = monthStart(month, 1);
  const canPrev = !min || addDays(month, -1) >= min;
  const canNext = !max || next <= max;
  const pick = (day: DayKey) => {
    if (!inRange(day)) return;
    onPick(day);
    onClose();
  };

  return (
    <Dialog open onClose={onClose} title={title}>
      <div className="day-picker space-y-3">
        <ul className="flex flex-wrap gap-2" aria-label="Quick picks">
          {quickDays(today).map((q) => (
            <li key={q.label}>
              <button
                type="button"
                disabled={!inRange(q.day)}
                onClick={() => pick(q.day)}
                className={`btn btn-sm tile ${q.day === value ? "tile-join" : "tile-dark"}`}
              >
                {q.label}
              </button>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn tile tile-dark !min-h-[40px] !w-11 !p-0"
            onClick={() => setMonth(prev)}
            disabled={!canPrev}
            aria-label="The month before"
          >
            <PixelIcon name="left" size={13} />
          </button>
          <div className="flex-1 text-center font-display text-[12px] leading-none text-ink sm:text-[13px]" aria-live="polite">
            <span aria-hidden="true">{seasonOf(Number(month.slice(5, 7)))} </span>
            {formatMonth(month, "long")}
          </div>
          <button
            type="button"
            className="btn tile tile-dark !min-h-[40px] !w-11 !p-0"
            onClick={() => setMonth(next)}
            disabled={!canNext}
            aria-label="The month after"
          >
            <PixelIcon name="right" size={13} />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center" role="grid" aria-label={formatMonth(month, "long")}>
          {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d, i) => (
            <div key={d} role="columnheader" className={`pb-1 font-display text-[8px] uppercase ${i >= 5 ? "text-free" : "text-ink-faint"}`}>
              {d}
            </div>
          ))}
          {shown.map((day) => {
            const otherMonth = day.slice(0, 7) !== month.slice(0, 7);
            const weekend = weekdayOf(day) >= 6;
            const chosen = day === value;
            const isToday = day === today;
            const ok = inRange(day);
            return (
              <button
                key={day}
                type="button"
                role="gridcell"
                aria-selected={chosen}
                aria-label={`${formatDayKey(day, "long")}${isToday ? ", today" : ""}`}
                aria-current={isToday ? "date" : undefined}
                disabled={!ok}
                onClick={() => pick(day)}
                className={`day-picker-day relative flex aspect-square items-center justify-center text-[22px] leading-none ${
                  chosen ? "tile tile-join" : isToday ? "tile tile-locked" : weekend ? "day-picker-weekend" : "day-picker-plain"
                } ${otherMonth ? "opacity-40" : ""} ${ok ? "" : "cursor-not-allowed opacity-20"}`}
              >
                {Number(day.slice(8, 10))}
                {isToday && !chosen && <span className="absolute bottom-[3px] left-1/2 h-1 w-1 -translate-x-1/2 bg-current" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
    </Dialog>
  );
}
