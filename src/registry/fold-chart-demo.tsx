"use client";

import { Playground } from "./playground";
import { FoldChart, type Fold } from "./ui/fold-chart";

// A made-up pottery studio's bank account over a year, for the preview only.
const year: Fold[] = [
  { label: "Jan", group: "Q1", in: 3120, out: 3480, note: "Quiet after the holidays" },
  { label: "Feb", group: "Q1", in: 3460, out: 3310 },
  { label: "Mar", group: "Q1", in: 4280, out: 3620, note: "Spring classes began" },
  { label: "Apr", group: "Q2", in: 4910, out: 3890 },
  { label: "May", group: "Q2", in: 4650, out: 8240, note: "Bought the second kiln" },
  { label: "Jun", group: "Q2", in: 5380, out: 4010, note: "First month with both kilns" },
  { label: "Jul", group: "Q3", in: 3240, out: 3760, note: "Closed for two weeks" },
  { label: "Aug", group: "Q3", in: 3890, out: 3570 },
  { label: "Sep", group: "Q3", in: 5720, out: 4180, note: "Evening classes filled up" },
  { label: "Oct", group: "Q4", in: 6140, out: 4420 },
  { label: "Nov", group: "Q4", in: 7480, out: 5060, note: "Gift orders came early" },
  { label: "Dec", group: "Q4", in: 9260, out: 5390, note: "The winter market" },
];

const dollars = (amount: number) => `${amount < 0 ? "−" : ""}$${Math.abs(amount).toLocaleString("en-US")}`;

// The Fold Chart preview. On the client, as it passes a function.
export function FoldChartDemo() {
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-4xl items-center px-5 py-10 sm:px-10">
      <Playground
        of={FoldChart}
        props={{
          data: year,
          title: "Slow Clay Studio, 2025",
          opening: 9400,
          units: ["Months", "Quarters"],
          format: dollars,
          height: 380,
        }}
        controls={{
          front: { type: "color", value: "#0b8457" },
          back: { type: "color", value: "#e56f95" },
          data: { type: "items", min: 1, label: "Months" },
          height: { type: "range", min: 220, max: 520, step: 20, value: 380 },
        }}
      />
    </div>
  );
}
