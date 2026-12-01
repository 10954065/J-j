/** Builds an iCalendar export of unavailable dates. Contains no guest personal data. */

export interface ExportBlock {
  uid: string;
  start: string;
  end: string;
  summary: string;
  stamp: Date;
}

const compact = (date: string) => date.replace(/-/g, "");
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

function fold(line: string): string {
  const chunks: string[] = [];
  for (let i = 0; i < line.length; i += 73) chunks.push((i ? " " : "") + line.slice(i, i + 73));
  return chunks.join("\r\n");
}

function escapeText(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");
}

export function buildCalendar(name: string, blocks: ExportBlock[]): string {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Jay Jordans Apartments//Direct bookings//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${escapeText(name)}`];
  for (const b of blocks) {
    lines.push(
      "BEGIN:VEVENT",
      `UID:${b.uid}`,
      `DTSTAMP:${stamp(b.stamp)}`,
      `DTSTART;VALUE=DATE:${compact(b.start)}`,
      `DTEND;VALUE=DATE:${compact(b.end)}`,
      `SUMMARY:${escapeText(b.summary)}`,
      "TRANSP:OPAQUE",
      "END:VEVENT",
    );
  }
  lines.push("END:VCALENDAR");
  return `${lines.map(fold).join("\r\n")}\r\n`;
}
