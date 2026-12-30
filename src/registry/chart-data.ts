import type { BarView } from "./ui/bar-chart";
import type { LineView } from "./ui/line-chart";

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
