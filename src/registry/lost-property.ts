import type { TileView } from "./ui/tile-chart";

// A year at a made-up railway's lost property office, for the Tile Chart preview only.
export type LostThing = {
  item: string;
  detail: string;
  station: string;
  month: string;
  day: number;
  // Hour of the day it was handed in, with the minutes as a fraction.
  hour: number;
  // Weeks until someone came for it; null when nobody did.
  weeks: number | null;
};

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const STATIONS = ["Quay Street", "Saltmarsh", "Old Foundry", "Lantern Hill", "Ferry Road", "Mill Lane"];

const COMMUTE = [0, 0, 0, 0, 0, 1, 4, 13, 20, 9, 3, 2, 3, 3, 3, 5, 10, 19, 14, 6, 3, 2, 2, 1];
const EVENING = [3, 1, 0, 0, 0, 0, 1, 3, 4, 3, 3, 3, 4, 4, 4, 5, 6, 8, 10, 11, 12, 13, 14, 9];
const DAYTIME = [0, 0, 0, 0, 0, 0, 2, 5, 7, 8, 9, 9, 8, 9, 9, 9, 8, 8, 6, 4, 3, 2, 1, 0];

// How many of each, how likely each month and hour are, what share nobody collects, and how fast the rest go.
const KINDS = [
  { item: "Umbrellas", count: 190, months: [12, 10, 9, 8, 4, 2, 2, 3, 8, 19, 22, 13], hours: COMMUTE, never: 0.72, pace: 1.6,
    details: ["Black umbrella", "Folding umbrella, one rib bent", "Navy umbrella", "Clear dome umbrella", "Golf umbrella", "Child's umbrella with frog eyes"] },
  { item: "Phones", count: 130, months: [8, 8, 9, 9, 10, 10, 10, 9, 9, 10, 10, 14], hours: EVENING, never: 0.09, pace: 0.45,
    details: ["Phone, cracked screen", "Phone in a green case", "Phone, still ringing", "Phone with a ticket behind it", "Phone at 2% battery"] },
  { item: "Gloves", count: 110, months: [28, 22, 11, 3, 0, 0, 0, 0, 1, 6, 15, 24], hours: COMMUTE, never: 0.88, pace: 1.4,
    details: ["Left glove, grey wool", "Right glove, brown leather", "Pair of red mittens", "Left glove, black", "Right glove, touchscreen tips"] },
  { item: "Bags", count: 105, months: [7, 7, 8, 9, 8, 9, 13, 12, 8, 8, 8, 13], hours: DAYTIME, never: 0.24, pace: 1.1,
    details: ["Canvas tote with two library books", "Backpack with a packed lunch", "Laptop bag", "Gym bag", "Small suitcase"] },
  { item: "Sunglasses", count: 70, months: [0, 0, 2, 6, 13, 21, 25, 21, 10, 2, 0, 0], hours: DAYTIME, never: 0.66, pace: 1.3,
    details: ["Round sunglasses", "Sunglasses, one arm loose", "Tortoiseshell sunglasses", "Child's sunglasses"] },
];

const ODDITIES = [
  "A cello, no case", "The top tier of a wedding cake", "Set of false teeth", "A garden gnome holding a rod", "One roller skate",
  "A framed photo of a goat", "Trophy for second place", "A bag of 400 marbles", "Judge's wig", "A single stilt", "An accordion",
  "Prosthetic leg, left", "Jar of sourdough starter, named Clive", "A ship in a bottle", "Bowling ball, 12 lb", "A bee smoker",
  "Theatre crown", "A door handle",
];

// A seeded generator (mulberry32), so the server and the browser make the same year.
function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = randomFrom(1907);
const choose = <T,>(list: T[]) => list[Math.floor(random() * list.length)];
const weighted = (weights: number[]) => {
  let left = random() * weights.reduce((sum, weight) => sum + weight, 0);
  return weights.findIndex((weight) => (left -= weight) < 0);
};

type Kind = Omit<(typeof KINDS)[number], "count" | "details">;

function handIn({ item, months, hours, never, pace }: Kind, detail: string): LostThing {
  const month = weighted(months);
  return {
    item,
    detail,
    station: choose(STATIONS),
    month: MONTHS[month],
    day: 1 + Math.floor(random() * DAYS[month]),
    hour: weighted(hours) + Math.floor(random() * 60) / 60,
    weeks: random() < never ? null : Math.min(7.9, -Math.log(1 - random()) * pace),
  };
}

export const lostThings: LostThing[] = [
  ...KINDS.flatMap((kind) => Array.from({ length: kind.count }, () => handIn(kind, choose(kind.details)))),
  ...ODDITIES.map((detail) => handIn({ item: "Oddities", months: MONTHS.map(() => 1), hours: EVENING, never: 0.4, pace: 2.5 }, detail)),
];

const clock = (hour: number) => {
  const minutes = Math.round(hour * 60);
  return `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;
};

export function describeLost({ detail, station, day, month, hour, weeks }: LostThing) {
  const days = weeks === null ? 0 : Math.max(1, Math.round(weeks * 7));
  const end = weeks === null ? "Never collected." : `Collected after ${days} ${days === 1 ? "day" : "days"}.`;
  return `${detail}. ${station}, ${day} ${month}, ${clock(hour)}. ${end}`;
}

// The glazes in the order they were checked in, the largest group first.
export const lostColors = {
  Umbrellas: "#3563c9",
  Phones: "#c4820f",
  Gloves: "#1f9a83",
  Bags: "#c4452f",
  Sunglasses: "#8a5fc0",
  Oddities: "#7d8a2a",
};

export const lostViews: TileView<LostThing>[] = [
  { ask: "What gets lost?", answer: "Umbrellas, three times in ten.", shape: "columns", x: "item" },
  { ask: "When in the year?", answer: "Umbrellas in autumn, sunglasses all summer.", shape: "grid", x: { key: "month", order: MONTHS }, y: "item" },
  { ask: "At what hour?", answer: "On the way to work, and on the way home.", shape: "clock", x: { key: "hour", bins: { from: 0, to: 24, step: 1 }, format: (hour) => `${hour}:00` } },
  {
    ask: "Does anyone come back for it?",
    answer: "For phones, within the week. For gloves, rarely.",
    shape: "columns",
    x: { key: "weeks", bins: { from: 0, to: 8, step: 1 }, format: (week) => `Week ${Number(week) + 1}`, none: "Never" },
  },
];
