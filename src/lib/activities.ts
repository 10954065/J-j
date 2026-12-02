/**
 * Things to do at the house and around Aburi. Only list what the property actually offers or what
 * is genuinely nearby — guests and search engines both hold the site to it.
 */
export type Activity = { name: string; detail: string };

export const AT_THE_HOUSE: Activity[] = [
  { name: "Quad biking", detail: "Head out on quad bikes around the Aburi hills — ask our team to have them ready when you book." },
  { name: "Swimming", detail: "A private pool overlooking the hills, yours for the length of your stay." },
  { name: "Jacuzzi evenings", detail: "Warm water beside the pool as the evening cools on the ridge." },
  { name: "Cycling", detail: "Bikes for slow rides around the compound and the lanes nearby." },
  { name: "Board games", detail: "A shelf of games in the living room for long, loud evenings together." },
  { name: "Music & movie nights", detail: "A sound system and flat-screen TV in the air-conditioned living room." },
  { name: "Cooking & outdoor dining", detail: "Two full kitchens, the poolside pavilion and patios on both floors for long meals outside." },
];

export const AROUND_ABURI: Activity[] = [
  { name: "Aburi Botanical Gardens", detail: "Shaded walks among old trees in Ghana's historic botanical gardens, opened in 1890." },
  { name: "Wood carvers' stalls", detail: "Hand-carved pieces from the craft stalls Aburi is known for, along the road through town." },
  { name: "The cool of the ridge", detail: "Aburi sits on the Akuapem ridge, noticeably cooler than Accra and about an hour's drive from the city, traffic permitting." },
];
