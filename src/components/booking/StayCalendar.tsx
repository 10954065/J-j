"use client";

import { DayPicker, type DateRange } from "react-day-picker";
import "react-day-picker/style.css";
import { useEffect, useMemo, useState } from "react";

export interface AvailabilityData {
  today: string;
  earliestCheckIn: string;
  latestCheckIn: string;
  unavailable: string[];
  minNights: number;
  maxNights: number;
  maxGuests: number;
  closedToArrival: number[];
  closedToDeparture: number[];
}

type Props = {
  availability: AvailabilityData | null;
  checkIn: string | null;
  checkOut: string | null;
  onChange: (checkIn: string | null, checkOut: string | null) => void;
};

export function toIso(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
export function fromIso(s: string): Date {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
export function addIso(s: string, days: number): string {
  const d = fromIso(s);
  d.setDate(d.getDate() + days);
  return toIso(d);
}
function isoWeekday(s: string): number {
  const day = fromIso(s).getDay();
  return day === 0 ? 7 : day;
}

function useMonths(): number {
  const [months, setMonths] = useState(1);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 900px)");
    const update = () => setMonths(query.matches ? 2 : 1);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return months;
}

/**
 * Range picker that only allows valid stays: check-in on an open night, check-out no later
 * than the next unavailable night (a departure day can be another guest's arrival day).
 */
export function StayCalendar({ availability, checkIn, checkOut, onChange }: Props) {
  const months = useMonths();
  const unavailable = useMemo(() => new Set(availability?.unavailable ?? []), [availability]);

  const firstBlockedAfterCheckIn = useMemo(() => {
    if (!checkIn || !availability) return null;
    return availability.unavailable.find((night) => night > checkIn) ?? null;
  }, [availability, checkIn]);

  const canCheckIn = (iso: string): boolean => {
    if (!availability) return false;
    if (iso < availability.earliestCheckIn || iso > availability.latestCheckIn) return false;
    if (unavailable.has(iso)) return false;
    return !availability.closedToArrival.includes(isoWeekday(iso));
  };

  const canCheckOut = (iso: string): boolean => {
    if (!availability || !checkIn || iso <= checkIn) return false;
    if (iso < addIso(checkIn, availability.minNights) || iso > addIso(checkIn, availability.maxNights)) return false;
    if (firstBlockedAfterCheckIn && iso > firstBlockedAfterCheckIn) return false;
    return !availability.closedToDeparture.includes(isoWeekday(iso));
  };

  const choosingCheckOut = Boolean(checkIn && !checkOut);
  const disabled = (date: Date): boolean => {
    const iso = toIso(date);
    if (choosingCheckOut && iso > (checkIn as string)) return !canCheckOut(iso);
    return !canCheckIn(iso);
  };

  function handleSelect(_range: DateRange | undefined, trigger: Date) {
    const iso = toIso(trigger);
    if (choosingCheckOut && iso > (checkIn as string) && canCheckOut(iso)) {
      onChange(checkIn, iso);
      return;
    }
    if (canCheckIn(iso)) onChange(iso, null);
  }

  const selected: DateRange | undefined = checkIn ? { from: fromIso(checkIn), to: checkOut ? fromIso(checkOut) : undefined } : undefined;

  return (
    <div className="jj-calendar">
      <DayPicker
        mode="range"
        selected={selected}
        onSelect={handleSelect}
        disabled={disabled}
        numberOfMonths={months}
        defaultMonth={checkIn ? fromIso(checkIn) : undefined}
        startMonth={availability ? fromIso(availability.today) : undefined}
        endMonth={availability ? fromIso(availability.latestCheckIn) : undefined}
        weekStartsOn={1}
        showOutsideDays={false}
        labels={{
          // Lead with the visible number so voice-control users can say "click 14".
          labelDayButton: (date, modifiers) =>
            [
              `${date.getDate()} ${new Intl.DateTimeFormat("en-GB", { weekday: "long", month: "long", year: "numeric" }).format(date)}`,
              modifiers.today ? "today" : "",
              modifiers.selected ? "selected" : "",
              unavailable.has(toIso(date)) ? "unavailable" : modifiers.disabled ? "not selectable" : "",
            ]
              .filter(Boolean)
              .join(", "),
        }}
        modifiers={{ booked: (d: Date) => unavailable.has(toIso(d)) }}
        modifiersClassNames={{ booked: "jj-booked" }}
        footer={
          <p className="mt-4 text-sm text-muted" aria-live="polite">
            {!checkIn && "Select your arrival date."}
            {checkIn && !checkOut && `Now select your departure date${availability && availability.minNights > 1 ? ` (minimum ${availability.minNights} nights)` : ""}.`}
            {checkIn && checkOut && "Dates selected. Choose a new arrival date to change them."}
          </p>
        }
      />
      <style>{`
        .jj-calendar .rdp-root {
          --rdp-accent-color: var(--color-ink);
          --rdp-accent-background-color: var(--color-sand);
          --rdp-range_middle-background-color: var(--color-sand);
          --rdp-range_start-date-background-color: var(--color-ink);
          --rdp-range_end-date-background-color: var(--color-ink);
          --rdp-today-color: var(--color-ochre-deep);
          --rdp-day-width: 2.6rem;
          --rdp-day-height: 2.6rem;
          --rdp-day_button-width: 2.5rem;
          --rdp-day_button-height: 2.5rem;
          --rdp-months-gap: 2.5rem;
          --rdp-disabled-opacity: 0.3;
          font-family: var(--font-sans);
        }
        .jj-calendar .rdp-month_caption { font-family: var(--font-display); font-size: 1.4rem; }
        .jj-calendar .jj-booked:not(.rdp-selected) .rdp-day_button { text-decoration: line-through; }
        @media (max-width: 420px) {
          .jj-calendar .rdp-root { --rdp-day-width: 2.3rem; --rdp-day-height: 2.3rem; --rdp-day_button-width: 2.2rem; --rdp-day_button-height: 2.2rem; }
        }
      `}</style>
    </div>
  );
}
