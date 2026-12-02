"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useSyncExternalStore } from "react";
import { track } from "@/lib/track";

type Props = { maxGuests: number; tone?: "dark" | "light"; compact?: boolean };

const subscribeNever = () => () => undefined;

function isoToday(offset = 0): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + offset);
  return d.toISOString().slice(0, 10);
}

/** Dates + party size → the reservation flow. Availability is checked authoritatively there. */
export function StayPlanner({ maxGuests, tone = "dark", compact = false }: Props) {
  const router = useRouter();
  const id = useId();
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(2);
  const [error, setError] = useState<string | null>(null);
  // The visitor's "today" is only known in the browser; never read the clock during prerender.
  const min = useSyncExternalStore(subscribeNever, () => isoToday(), () => undefined);
  const minOut = useSyncExternalStore(subscribeNever, () => isoToday(1), () => undefined);
  const today = min && minOut ? { min, minOut } : undefined;

  const dark = tone === "dark";
  const field = `w-full bg-transparent text-[0.95rem] outline-none ${dark ? "[color-scheme:dark]" : "[color-scheme:light]"}`;
  const cell = `flex min-w-0 flex-1 flex-col gap-1 px-5 py-3.5 ${dark ? "border-ivory/15" : "border-ink/10"}`;
  // Small uppercase labels need full 4.5:1 contrast, so they use a solid muted tone rather than opacity.
  const label = `eyebrow ${dark ? "text-ivory/75" : "text-muted"}`;

  function submit(event: React.FormEvent) {
    event.preventDefault();
    if (checkIn && checkOut && checkOut <= checkIn) {
      setError("Check-out must be after check-in.");
      return;
    }
    setError(null);
    const params = new URLSearchParams({ adults: String(guests) });
    if (checkIn) params.set("checkIn", checkIn);
    if (checkOut) params.set("checkOut", checkOut);
    track("booking_search", { guests, hasDates: Boolean(checkIn && checkOut) });
    router.push(`/reserve?${params.toString()}`);
  }

  return (
    <form
      onSubmit={submit}
      aria-label="Check availability"
      className={`flex w-full flex-col overflow-hidden md:flex-row md:items-stretch ${
        dark ? "bg-ink/45 text-ivory ring-1 ring-ivory/25 backdrop-blur-xl" : "bg-paper text-ink ring-1 ring-ink/15"
      }`}
    >
      <label htmlFor={`${id}-in`} className={`${cell} border-b md:border-b-0 md:border-r`}>
        <span className={label}>Arrive</span>
        <input id={`${id}-in`} type="date" min={today?.min} value={checkIn} onChange={(e) => setCheckIn(e.target.value)} className={field} />
      </label>
      <label htmlFor={`${id}-out`} className={`${cell} border-b md:border-b-0 md:border-r`}>
        <span className={label}>Depart</span>
        <input id={`${id}-out`} type="date" min={checkIn || today?.minOut} value={checkOut} onChange={(e) => setCheckOut(e.target.value)} className={field} />
      </label>
      <label htmlFor={`${id}-guests`} className={`${cell} ${compact ? "" : "md:max-w-48"}`}>
        <span className={label}>Guests</span>
        <select id={`${id}-guests`} value={guests} onChange={(e) => setGuests(Number(e.target.value))} className={`${field} appearance-none`}>
          {Array.from({ length: maxGuests }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n} className="text-ink">
              {n} {n === 1 ? "guest" : "guests"}
            </option>
          ))}
        </select>
      </label>
      <div className="p-2">
        <button type="submit" className={`btn h-full w-full whitespace-nowrap px-7 ${dark ? "btn-ivory" : "btn-ink"}`}>
          Check availability
        </button>
      </div>
      {error && (
        <p role="alert" className={`px-5 pb-3 text-sm md:hidden ${dark ? "text-ochre" : "text-danger"}`}>
          {error}
        </p>
      )}
    </form>
  );
}
