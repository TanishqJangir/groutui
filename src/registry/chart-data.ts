import type { AreaView } from "./ui/area-chart";
import type { BarView } from "./ui/bar-chart";
import type { DonutView } from "./ui/donut-chart";
import type { LineView } from "./ui/line-chart";
import type { PieView } from "./ui/pie-chart";
import type { PointView } from "./ui/point-chart";
import type { RankView } from "./ui/rank-chart";

// Made-up numbers for the previews of the simple charts. Preview only.
// Rows with the period before beside them.
const beside = (labels: string[], values: number[], before: number[]) => labels.map((label, i) => ({ label, value: values[i], before: before[i] }));

const WEEK = "Mon Tue Wed Thu Fri Sat Sun".split(" ");
const lastWeek = [176, 189, 214, 205, 251, 318, 306];
export const cups: BarView[] = [
  { name: "This week", names: ["this week", "last week"], data: beside(WEEK, [184, 201, 196, 238, 272, 341, 298], lastWeek) },
  { name: "Last week", names: ["last week", "the week before"], data: beside(WEEK, lastWeek, [169, 194, 188, 211, 236, 297, 312]) },
];

const HOURS = "6am 7am 8am 9am 10am 11am 12pm 1pm 2pm 3pm 4pm 5pm 6pm 7pm 8pm 9pm 10pm".split(" ");
const room = (name: string, indoors: number[], outdoors: number[]): LineView => ({
  name,
  labels: HOURS,
  lines: [
    { name: "Indoors", values: indoors },
    { name: "Outdoors", values: outdoors, color: "#d2691e" },
  ],
});
export const rooms: LineView[] = [
  room("Today", [18.2, 18.4, 19.1, 19.8, 20.4, 20.3, 20.9, 21.6, 21.9, 22.3, 22.4, 22, 21.6, 21.7, 21.2, 20.6, 20.1], [9.1, 9.8, 11.2, 13.1, 14.9, 15.6, 17.2, 18.4, 19.1, 19.2, 18.3, 17.9, 16.2, 14.6, 13.4, 12.3, 11.2]),
  room("Yesterday", [17.6, 17.9, 18.4, 18.6, 19.2, 19.7, 19.9, 19.6, 20, 20.3, 20.1, 19.9, 19.8, 19.4, 19.5, 19.1, 18.9], [7.4, 7.6, 8.3, 9.4, 9.8, 9.1, 10.2, 11, 11.4, 10.9, 10.1, 10.4, 9.7, 9.2, 8.9, 8.4, 8.1]),
];

const readers = [1180, 1310, 1290, 1620, 1980, 2040, 1960, 2310, 2870, 2950, 3240, 3980];
const yearBefore = [420, 510, 560, 540, 630, 720, 700, 790, 880, 860, 990, 1090];
// Each day of December so far and of November, which add up to their months above.
const december = [101, 106, 109, 107, 104, 107, 114, 121, 122, 119, 117, 122, 131, 136, 134, 130, 129, 135, 143, 147, 144, 139, 140, 148, 158, 162, 159, 156, 164, 176];
const november = [89, 87, 84, 86, 91, 94, 93, 91, 95, 101, 105, 104, 101, 100, 106, 112, 115, 113, 110, 112, 118, 123, 122, 119, 121, 127, 131, 129, 128, 133];
const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
export const letterReaders: AreaView[] = [
  { name: "Year", names: ["this year", "last year"], data: beside(MONTHS, readers, yearBefore) },
  { name: "6 months", names: ["last 6 months", "the 6 months before"], data: beside(MONTHS.slice(6), readers.slice(6), readers) },
  { name: "1 month", names: ["this month", "last month"], data: beside(december.map((_, i) => `${i + 1} Dec`), december, november) },
];

// Size in square metres, and rent a month.
const flat = (label: string, x: number, y: number) => ({ label, x, y });
export const flats: PointView[] = [
  {
    name: "City",
    points: [
      flat("Bell Yard", 29, 980),
      flat("Dove Lane", 31, 1060),
      flat("Elm Road", 34, 1090),
      flat("Market Square", 38, 1270),
      flat("Station Row", 41, 1240),
      flat("Lime Avenue", 44, 1180),
      flat("Canal Street", 47, 1290),
      flat("Church Hill", 52, 1460),
      flat("Abbey Close", 55, 1330),
      flat("Mill Lane", 58, 1120),
      flat("Orchard Court", 63, 1540),
      flat("Rope Walk", 66, 1790),
      flat("Bridge End", 69, 1620),
      flat("Harbour View", 72, 1960),
      flat("Tanner Street", 78, 1820),
      flat("Quay House", 82, 2230),
      flat("Park Side", 85, 2140),
      flat("Fountain Place", 91, 2080),
    ],
  },
  {
    name: "Suburbs",
    points: [
      flat("Station Road", 48, 1060),
      flat("School Lane", 54, 1040),
      flat("Green End", 58, 990),
      flat("Oak Drive", 62, 1160),
      flat("Fern Road", 67, 1150),
      flat("Hazel Close", 71, 1290),
      flat("Brook Street", 75, 1180),
      flat("Church Lane", 80, 1370),
      flat("Meadow Way", 88, 1430),
      flat("High View", 92, 1560),
      flat("Willow Walk", 96, 1290),
      flat("Long Acre", 104, 1690),
    ],
  },
];

const day = (values: number[]) => ["Sleep", "Work", "Family", "Chores", "Reading", "Outdoors"].map((label, i) => ({ label, value: values[i] }));
export const hours: DonutView[] = [
  { name: "Weekday", data: day([7.5, 8, 3.5, 2.5, 1, 1.5]) },
  { name: "Weekend", data: day([9, 0.5, 6, 3, 2, 3.5]) },
];

const SHELVES = ["Crime", "Travel", "Cooking", "Poetry", "History", "Gardening"];
export const loans: RankView[] = [
  { name: "Winter", names: ["this winter", "last winter"], data: beside(SHELVES, [412, 168, 297, 121, 254, 64], [374, 192, 241, 88, 263, 71]) },
  { name: "Summer", names: ["this summer", "last summer"], data: beside(SHELVES, [318, 386, 174, 98, 143, 229], [335, 312, 189, 74, 151, 176]) },
];

// Cents of the price of one cup.
const price = (cents: number[]) => ["Wages", "Rent", "Beans", "Milk", "Cup", "Profit"].map((label, i) => ({ label, value: cents[i] }));
export const coffee: PieView[] = [
  { name: "Flat white", data: price([126, 92, 64, 71, 38, 29]) },
  { name: "Filter", data: price([96, 80, 62, 12, 30, 20]) },
];
