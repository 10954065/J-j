/**
 * Minimal, defensive iCalendar (RFC 5545) reader for availability feeds such as Airbnb's.
 * Extracts VEVENT date ranges only; ignores everything else.
 */

export interface CalendarEvent {
  uid: string;
  /** First blocked night (YYYY-MM-DD). */
  start: string;
  /** First open night again — exclusive end (YYYY-MM-DD). */
  end: string;
  summary: string;
}

const MAX_EVENTS = 2000;

function unfold(text: string): string[] {
  return text.replace(/\r\n|\r/g, "\n").replace(/\n[ \t]/g, "").split("\n");
}

/** DTSTART/DTEND value → calendar date. Date-times are reduced to their UTC date (Accra is UTC+0). */
function toDate(value: string): string | null {
  const m = /^(\d{4})(\d{2})(\d{2})/.exec(value.trim());
  return m ? `${m[1]}-${m[2]}-${m[3]}` : null;
}

function nextDay(date: string): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}

export function parseCalendar(text: string): CalendarEvent[] {
  if (!text.includes("BEGIN:VCALENDAR")) throw new Error("Not an iCalendar feed");
  const events: CalendarEvent[] = [];
  let current: Record<string, string> | null = null;

  for (const line of unfold(text)) {
    if (line === "BEGIN:VEVENT") {
      current = {};
      continue;
    }
    if (line === "END:VEVENT") {
      if (current) {
        const start = current.DTSTART ? toDate(current.DTSTART) : null;
        let end = current.DTEND ? toDate(current.DTEND) : null;
        if (start && (!end || end <= start)) end = nextDay(start);
        const cancelled = current.STATUS?.toUpperCase() === "CANCELLED";
        if (start && end && !cancelled) {
          events.push({ uid: (current.UID || `${start}-${end}`).slice(0, 255), start, end, summary: (current.SUMMARY ?? "").slice(0, 200) });
          if (events.length >= MAX_EVENTS) break;
        }
      }
      current = null;
      continue;
    }
    if (!current) continue;
    const colon = line.indexOf(":");
    if (colon <= 0) continue;
    const name = line.slice(0, colon).split(";")[0].toUpperCase();
    if (["UID", "DTSTART", "DTEND", "SUMMARY", "STATUS"].includes(name)) current[name] = line.slice(colon + 1).trim();
  }
  return events;
}
