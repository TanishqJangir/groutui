import type { BarView } from "./ui/bar-chart";

// Made-up numbers for the previews of the simple charts. Preview only.
// Rows with the period before beside them.
const beside = (labels: string[], values: number[], before: number[]) => labels.map((label, i) => ({ label, value: values[i], before: before[i] }));

const WEEK = "Mon Tue Wed Thu Fri Sat Sun".split(" ");
const lastWeek = [176, 189, 214, 205, 251, 318, 306];
export const cups: BarView[] = [
  { name: "This week", names: ["this week", "last week"], data: beside(WEEK, [184, 201, 196, 238, 272, 341, 298], lastWeek) },
  { name: "Last week", names: ["last week", "the week before"], data: beside(WEEK, lastWeek, [169, 194, 188, 211, 236, 297, 312]) },
];
