/**
 * Verified launch content for Jay Jordans Apartments.
 * Every statement here is traceable to docs/PROPERTY_INFORMATION.md. Items awaiting client
 * confirmation are flagged in admin-facing notes, never presented to guests as fact.
 */

export const PROPERTY = {
  slug: "jay-jordans-apartments",
  name: "Jay Jordans Apartments",
  locality: "Aburi",
  region: "Eastern Region",
  country: "Ghana",
  mapQuery: "Aburi, Eastern Region, Ghana",
  directions:
    "Exact directions are shared with confirmed guests. Aburi sits on the Akuapem ridge above Accra.",
  checkInTime: "14:00",
  checkOutTime: "11:00",
  instagramUrl: "https://www.instagram.com/jayjordansapt/",
  airbnbUrl: "https://www.airbnb.com/rooms/1602912039372527888",
} as const;

export const UNITS = [
  { code: "MASTER", name: "Master Bedroom", floor: "Second floor", bedSummary: "Queen bed", bathroomSummary: "En-suite with bathtub and shower", description: "Walk-in closet, flat-screen TV and an elegant en-suite bathroom." },
  { code: "B1", name: "Bedroom 1", floor: "Ground floor", bedSummary: "Double bed", bathroomSummary: "En-suite with bathtub and shower", description: "Flat-screen TV and wardrobe." },
  { code: "B2", name: "Bedroom 2", floor: "Ground floor", bedSummary: "Double bed", bathroomSummary: "En-suite with shower", description: "Flat-screen TV and wardrobe." },
  { code: "B3", name: "Bedroom 3", floor: "Ground floor", bedSummary: "Double bed", bathroomSummary: "En-suite with shower", description: "Flat-screen TV and wardrobe." },
  { code: "B4", name: "Bedroom 4", floor: "Second floor", bedSummary: "Double bed", bathroomSummary: "En-suite with bathtub and shower", description: "Flat-screen TV and wardrobe." },
  { code: "B5", name: "Bedroom 5", floor: "Second floor", bedSummary: "Double bed", bathroomSummary: "En-suite with shower", description: "Flat-screen TV and wardrobe." },
  { code: "B6", name: "Bedroom 6", floor: "Second floor", bedSummary: "Double bed", bathroomSummary: "En-suite with bathtub and shower", description: "Flat-screen TV and wardrobe." },
] as const;

export const OPTION = {
  slug: "the-residence",
  name: "The Residence",
  headline: "Your party, the house to yourselves",
  summary:
    "The ground and second floors of Jay Jordans — en-suite bedrooms opened to match your party, with the pool, Jacuzzi, living room, two kitchens and patios shared by your group alone.",
  description: [
    "Reservations are made for your whole party. We open one en-suite bedroom for every two guests — a couple has a private bedroom, a group of twelve has six — while the rest of the house stays locked and private to you.",
    "Every guest shares the second-floor living room with its sound system, board games and dining table, both fully equipped kitchens, the pool and Jacuzzi, and the patios on both floors.",
    "Housekeeping support, drinking water and bathroom essentials on arrival, 24-hour security and free parking within the compound are included.",
  ].join("\n\n"),
  baseGuests: 2,
  maxGuests: 12,
  guestsPerRoom: 2,
  minNights: 1,
  maxNights: 30,
} as const;

export const AMENITIES: { category: string; name: string; detail?: string; featured?: boolean }[] = [
  { category: "Outdoors", name: "Private swimming pool", detail: "Overlooking Aburi's natural surroundings", featured: true },
  { category: "Outdoors", name: "Jacuzzi", detail: "Set beside the pool", featured: true },
  { category: "Outdoors", name: "Patios on two floors", detail: "Outdoor furniture and dining", featured: true },
  { category: "Outdoors", name: "Poolside pavilion", detail: "Covered seating beside the pool" },
  { category: "Outdoors", name: "Bikes" },
  { category: "Living", name: "Living room", detail: "Air conditioning, flat-screen TV, sound system, board games", featured: true },
  { category: "Living", name: "Dining area" },
  { category: "Living", name: "High-speed Wi-Fi" },
  { category: "Living", name: "Air conditioning" },
  { category: "Kitchens", name: "Two fully equipped kitchens", detail: "One on each floor", featured: true },
  { category: "Kitchens", name: "Oven, microwave, toaster, kettle and blender" },
  { category: "Bedrooms", name: "En-suite bathroom in every room" },
  { category: "Bedrooms", name: "Flat-screen TV and wardrobe in every room" },
  { category: "Bedrooms", name: "Room-darkening curtains, extra pillows and blankets" },
  { category: "Bedrooms", name: "Lock on bedroom doors" },
  { category: "Bathrooms", name: "Hot water, towels, shampoo, conditioner and body soap" },
  { category: "Bathrooms", name: "Bathtubs in selected rooms" },
  { category: "Services", name: "Housekeeping support", featured: true },
  { category: "Services", name: "24-hour security", detail: "Exterior CCTV covers outdoor common areas only", featured: true },
  { category: "Services", name: "Staff available 24 hours for check-in" },
  { category: "Services", name: "Free parking within the compound" },
  { category: "Services", name: "Drinking water and bathroom essentials on arrival" },
  { category: "Services", name: "Washing machine and iron" },
  { category: "Safety", name: "Smoke alarm, fire extinguisher and first-aid kit" },
];

export const GALLERY_CATEGORIES = [
  { slug: "exterior", name: "Architecture & grounds" },
  { slug: "pool", name: "Pool & Jacuzzi" },
  { slug: "living", name: "Living & dining" },
  { slug: "kitchens", name: "Kitchens" },
  { slug: "bedrooms", name: "Bedrooms" },
  { slug: "bathrooms", name: "Bathrooms" },
] as const;

/** Specific alt text for images that were reviewed individually; others get honest generic text. */
export const KNOWN_ALTS: Record<string, { alt: string; category: string; featured?: boolean }> = {
  "cover-1.jpg": { alt: "Jay Jordans Apartments lit at night from above, with the blue-lit pool, palms and lawn", category: "exterior", featured: true },
  "cover-2.jpg": { alt: "The house from above by day: white and slate facades, stone cladding and a glass-railed patio", category: "exterior", featured: true },
  "cover-3.jpg": { alt: "Living room with grey tufted sofas, marble floor and a marble media wall", category: "living", featured: true },
  "cover-4.jpg": { alt: "Jacuzzi in the foreground of the pool, with the house and palms behind", category: "pool", featured: true },
  "cover-5.jpg": { alt: "Covered poolside pavilion with lounge seating beside the pool and lawn", category: "pool", featured: true },
  "exterior-5.jpg": { alt: "Front of the house with manicured lawn, stone-clad walls and the Aburi hills beyond", category: "exterior", featured: true },
  "pool-3.jpg": { alt: "Swimming pool framed by palms under a bright sky", category: "pool", featured: true },
  "bedroom-4-1.jpg": { alt: "Bedroom with a double bed, white wardrobe and blue curtains", category: "bedrooms" },
  // The listing's photo tour files these under "bedroom 6–8", but none of them shows a bedroom.
  "bedroom-6-1.jpg": { alt: "The poolside pavilion and blue-lit pool at night, seen from above", category: "pool" },
  "bedroom-6-2.jpg": { alt: "The pool from above, with the J&J monogram set into the tiles", category: "pool" },
  "bedroom-6-3.jpg": { alt: "Pool and Jacuzzi from above, with the J&J monogram set into the tiles", category: "pool" },
  "bedroom-6-4.jpg": { alt: "The house and grounds lit at night, seen from above", category: "exterior" },
  "bedroom-6-5.jpg": { alt: "Hallway with a marble floor, panelled white walls and framed artwork", category: "living" },
  "bedroom-6-6.jpg": { alt: "The poolside pavilion above a stone-clad wall and lawn, by day", category: "pool" },
  "bedroom-6-7.jpg": { alt: "Covered entrance with a hanging egg chair, planters and the main staircase", category: "exterior" },
  "bedroom-6-8.jpg": { alt: "Covered outdoor lounge with wicker seating and a bar counter, overlooking the hills", category: "exterior" },
  "bedroom-7-1.jpg": { alt: "Hallway with a marble floor and giraffe artwork, the laundry area beyond", category: "living" },
  "bedroom-8-1.jpg": { alt: "The house lit at night from above, with the pool, palms and lawn", category: "exterior" },
};

export function categoryForFile(file: string): string | null {
  if (KNOWN_ALTS[file]) return KNOWN_ALTS[file].category;
  if (file.startsWith("exterior")) return "exterior";
  if (file.startsWith("pool")) return "pool";
  if (file.startsWith("living") || file.startsWith("dining")) return "living";
  if (file.startsWith("full-kitchen")) return "kitchens";
  if (file.startsWith("bedroom")) return "bedrooms";
  if (file.startsWith("full-bathroom")) return "bathrooms";
  return null;
}

export const GENERIC_ALT: Record<string, string> = {
  exterior: "Exterior and grounds of Jay Jordans Apartments, Aburi",
  pool: "Pool area at Jay Jordans Apartments",
  living: "Living and dining space at Jay Jordans Apartments",
  kitchens: "One of the two fully equipped kitchens at Jay Jordans Apartments",
  bedrooms: "En-suite bedroom at Jay Jordans Apartments",
  bathrooms: "En-suite bathroom at Jay Jordans Apartments",
};

export const SITE_CONTENT: Record<string, Record<string, string>> = {
  "home.hero": {
    eyebrow: "Aburi · Eastern Region · Ghana",
    title: "A house in the hills, kept for your party alone.",
    body: "En-suite bedrooms in the hills above Accra, a pool and Jacuzzi overlooking Aburi's green surroundings, and the rooms you need opened just for you.",
    primaryCta: "Check availability",
    secondaryCta: "Explore the residence",
  },
  "home.intro": {
    eyebrow: "The house",
    title: "Slate, glass and marble, set into the Aburi ridge.",
    body: "Jay Jordans is a contemporary home on the hillside at Aburi, where the air runs cooler than the coast. Glass-railed patios look out over palms and lawn; inside, marble floors and timber-slatted walls lead to en-suite bedrooms on the ground and second floors.",
  },
  "home.residence": {
    eyebrow: "How a stay works",
    title: "Rooms opened for your party, shared spaces for your group alone.",
    body: "Book for the number of guests travelling. We open one en-suite bedroom for every two guests — from a single private room for a couple to six rooms for twelve — and the pool, Jacuzzi, living room, kitchens and patios are yours throughout.",
  },
  "home.experiences": {
    eyebrow: "Days at Jay Jordans",
    title: "Slow mornings, long afternoons by the water.",
    body: "Swim under the palms, sit in the Jacuzzi as the evening comes in, cook together in either kitchen and eat on the patio.",
  },
  "home.location": {
    eyebrow: "Aburi",
    title: "On the Akuapem ridge, above the city.",
    body: "Aburi is known for its cooler hill climate and green surroundings. Our team shares exact directions with every confirmed guest.",
  },
  "home.cta": {
    title: "Your stay begins here.",
    body: "Choose your dates and party size to see availability. Booking directly means you deal with our own team from the first message to check-out.",
    cta: "Check availability",
  },
  "experiences.intro": {
    title: "Experiences & amenities",
    body: "Everything here is part of every stay — no add-ons to unlock, and no shared facilities with other parties.",
  },
  "location.intro": {
    title: "Finding us in Aburi",
    body: "Jay Jordans sits in the hills of Aburi in Ghana's Eastern Region. For guest privacy and security, the exact address and directions are sent with your booking confirmation.",
  },
  "location.nearby": {
    title: "Nearby",
    body: "",
  },
  "contact.intro": {
    title: "Speak with our team",
    body: "Questions about a stay, a group booking or an extended visit? Send us a note and we will reply personally.",
  },
};

export const FAQS = [
  { question: "What time is check-in and check-out?", answer: "Check-in is from 2:00 PM and check-out is by 11:00 AM. Our staff are available 24 hours a day to welcome you." },
  { question: "How are bedrooms allocated?", answer: "Reservations are priced and prepared by party size. We open one en-suite bedroom for every two guests, up to six bedrooms for twelve guests. All shared spaces — pool, Jacuzzi, living room, both kitchens and the patios — are available to every guest." },
  { question: "Will we share the house with other guests?", answer: "Shared spaces are for your party. Bedrooms not allocated to your booking remain locked. The first floor of the building is occupied long-term and is separate from the guest areas." },
  { question: "Can we host a party or event?", answer: "No. The house is designed for rest and relaxation, so parties and events are not permitted. The number of overnight guests must match your booking." },
  { question: "Is there parking?", answer: "Yes — free parking within the compound." },
  { question: "Is the property secure?", answer: "Yes. There is 24-hour security on site. CCTV covers outdoor common areas only — the compound, garden and pool. There are no cameras inside the house." },
  { question: "Is the pool suitable for children?", answer: "Children are welcome, but please note the pool and Jacuzzi are not gated. Children must be supervised by an adult at all times." },
  { question: "Do you have a dryer and heating?", answer: "There is a washing machine and an iron. There is no tumble dryer or heating — Aburi's hill climate is cooler than Accra, but rooms are air-conditioned rather than heated." },
];

export const POLICY_VERSION = "2026-12-draft-1";

const PLACEHOLDER = "[[CLIENT TO CONFIRM]]";

export const POLICIES = [
  {
    slug: "cancellation",
    title: "Cancellation policy",
    body: `**Template for client review — not yet in force.**

## Reservation requests
A reservation request does not commit you to pay. If we cannot confirm your dates, or you withdraw the request before confirmation, nothing is charged.

## Paid reservations
- Cancellation more than ${PLACEHOLDER} days before arrival: ${PLACEHOLDER}.
- Cancellation within ${PLACEHOLDER} days of arrival: ${PLACEHOLDER}.
- No-shows: ${PLACEHOLDER}.

## Deposits
Where a deposit is taken, the balance is due ${PLACEHOLDER}.

## How refunds are made
Approved refunds are returned to the original payment method through Paystack. Processing times depend on your bank or mobile-money provider.

## Changes by us
If we must cancel for reasons within our control, you receive a full refund of all amounts paid.`,
  },
  {
    slug: "terms",
    title: "Terms & conditions",
    body: `**Template for client review — not yet in force.**

These terms apply to reservations made directly with ${PLACEHOLDER} (trading as Jay Jordans Apartments).

## Your reservation
- The lead guest must be 18 or over and present at check-in.
- The number of overnight guests must match your booking.
- Parties and events are not permitted.
- Check-in is from 2:00 PM; check-out is by 11:00 AM.

## Prices and payment
All prices are in Ghana cedis (GHS) and include the items shown in your price breakdown. Payments are processed securely by Paystack; we never see or store your card details.

## Your stay
Please treat the house with care. Damage beyond normal wear may be charged at cost. The pool and Jacuzzi are unsupervised and ungated; use is at your own risk and children must be supervised.

## Liability
${PLACEHOLDER}

## Governing law
These terms are governed by the laws of the Republic of Ghana.`,
  },
  {
    slug: "privacy",
    title: "Privacy policy",
    body: `**Template for client review — not yet in force.** Prepared with the Ghana Data Protection Act, 2012 (Act 843) in mind; please have it reviewed by your adviser.

## Who we are
${PLACEHOLDER} (trading as Jay Jordans Apartments) is the controller of personal data collected through this website.

## What we collect
- Booking details: name, email, phone, country, dates, party size and any requests you share.
- Payment records: amount, status and the Paystack reference. Card and mobile-money details are handled by Paystack and are never stored by us.
- Enquiries you send through the contact form.
- Anonymous usage counts (for example, how many people check availability). These contain no personal data and use no cookies.

## Why we use it
To manage your reservation, take payment, communicate about your stay, meet legal obligations and keep the site secure.

## How long we keep it
Reservation and payment records: ${PLACEHOLDER} years for accounting purposes. Enquiries: ${PLACEHOLDER} months.

## Sharing
We share data only with service providers needed to run bookings — Paystack (payments), our email provider and our hosting provider — and never sell it.

## Your rights
You may ask to access, correct or delete your personal data by contacting ${PLACEHOLDER}.`,
  },
] as const;
