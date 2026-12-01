# Airbnb calendar synchronisation (iCal)

## What it does

- **Import**: Airbnb bookings and blocked dates become *external blocks* — those dates can never be
  booked directly. Events removed from Airbnb (cancellations) are removed here at the next sync.
- **Export**: direct reservations and manual blocks are published as a private calendar link that
  Airbnb imports, so Airbnb stops selling those dates.

## Important limitation

iCal is **not real-time**. This site imports on the interval you set; Airbnb refreshes imported
calendars on its own schedule (often every few hours). In that window the same dates could be
booked on both channels. Safeguards:

- sync frequently (every 15–60 minutes via the scheduled job);
- keep payment holds short (Booking settings);
- any overlap is **flagged** on the dashboard ("Needs attention") and on the calendar (⚠) — the
  system never cancels anything automatically. Resolve by contacting one guest and cancelling on
  that channel.

## Setup (10 minutes)

1. **Admin → Calendar sync.**
2. In **Airbnb** → Listings → the listing → Availability → *Connect calendars* → **Export calendar**.
   Copy the link (it ends in `.ics`).
3. Paste it into *Airbnb export link*, tick **Active**, choose an interval, **Save**, then **Sync now**.
   The result shows how many events were imported. Check the admin calendar.
4. Copy the *Send direct bookings to Airbnb* link from the same screen.
5. In Airbnb → *Connect calendars* → **Import calendar**, paste it, name it "Jay Jordans direct".
6. Make sure the scheduled job runs (see DEPLOYMENT.md, step 7).

## Operating guide

| Situation | What to do |
|---|---|
| Sync shows *failed* | Read the error in Sync history. Common causes: link revoked/regenerated in Airbnb (paste the new one), Airbnb temporarily unavailable (it retries next run). |
| Conflict flagged | Open the reservation, contact the guest(s), cancel one booking on its channel, then mark the attention item resolved. |
| Export link leaked | *Replace link* on the Calendar sync screen, then update it in Airbnb. |
| Removing an imported block by hand | Possible, but it returns at the next sync if still in Airbnb. Cancel it in Airbnb instead. |

## Privacy

The import link is treated as a secret (never shown publicly or written to logs). The export feed
contains only dates and "Reserved" — no names, emails or phone numbers.
