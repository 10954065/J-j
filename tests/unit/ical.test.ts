import { describe, expect, it } from "vitest";
import { buildCalendar } from "@/lib/ical/export";
import { parseCalendar } from "@/lib/ical/parse";
import { isAllowedFeedUrl } from "@/lib/ical/sync";

const AIRBNB_STYLE = [
  "BEGIN:VCALENDAR",
  "PRODID;X-RICAL-TZSOURCE=TZINFO:-//Airbnb Inc//Hosting Calendar 1.0//EN",
  "VERSION:2.0",
  "BEGIN:VEVENT",
  "DTEND;VALUE=DATE:20270115",
  "DTSTART;VALUE=DATE:20270112",
  "UID:1418fb94e984-abc@airbnb.com",
  "DESCRIPTION:Reservation URL: https://www.airbnb.com/hosting/reservations/de",
  " tails/HMXXXX",
  "SUMMARY:Reserved",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART:20270201T140000Z",
  "DTEND:20270203T110000Z",
  "UID:datetime-event",
  "SUMMARY:Airbnb (Not available)",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270301",
  "UID:no-end",
  "END:VEVENT",
  "BEGIN:VEVENT",
  "DTSTART;VALUE=DATE:20270401",
  "DTEND;VALUE=DATE:20270405",
  "STATUS:CANCELLED",
  "UID:cancelled",
  "END:VEVENT",
  "END:VCALENDAR",
].join("\r\n");

describe("parseCalendar", () => {
  it("reads all-day, date-time and open-ended events and skips cancelled ones", () => {
    expect(parseCalendar(AIRBNB_STYLE)).toEqual([
      { uid: "1418fb94e984-abc@airbnb.com", start: "2027-01-12", end: "2027-01-15", summary: "Reserved" },
      { uid: "datetime-event", start: "2027-02-01", end: "2027-02-03", summary: "Airbnb (Not available)" },
      { uid: "no-end", start: "2027-03-01", end: "2027-03-02", summary: "" },
    ]);
  });

  it("rejects content that is not a calendar", () => {
    expect(() => parseCalendar("<html>Login</html>")).toThrow();
  });
});

describe("buildCalendar", () => {
  it("exports all-day events without guest data and round-trips through the parser", () => {
    const ics = buildCalendar("Test", [{ uid: "JJ-ABC123@jayjordans", start: "2027-05-01", end: "2027-05-04", summary: "Reserved (direct booking)", stamp: new Date("2027-01-01T00:00:00Z") }]);
    expect(ics).toContain("DTSTART;VALUE=DATE:20270501");
    expect(ics).toContain("DTEND;VALUE=DATE:20270504");
    expect(ics.endsWith("\r\n")).toBe(true);
    expect(parseCalendar(ics)).toEqual([{ uid: "JJ-ABC123@jayjordans", start: "2027-05-01", end: "2027-05-04", summary: "Reserved (direct booking)" }]);
  });
});

describe("isAllowedFeedUrl (SSRF guard)", () => {
  it.each([
    ["https://www.airbnb.com/calendar/ical/123.ics?s=abc", true],
    ["http://www.airbnb.com/calendar/ical/123.ics", false],
    ["https://localhost/feed.ics", false],
    ["https://127.0.0.1/feed.ics", false],
    ["https://169.254.169.254/latest/meta-data", false],
    ["https://[::1]/feed.ics", false],
    ["https://user:pass@example.com/feed.ics", false],
    ["file:///etc/passwd", false],
    ["not a url", false],
  ])("%s → %s", (url, allowed) => {
    expect(isAllowedFeedUrl(url)).toBe(allowed);
  });
});
