"use client";

import { Playground } from "./playground";
import { MirrorHills, type Hill } from "./ui/mirror-hills";

// A made-up woodpile, for the preview only: stacked in summer, burned in winter.
const months: Hill[] = [
  { label: "Jan", in: 40, out: 310 },
  { label: "Feb", in: 65, out: 280 },
  { label: "Mar", in: 180, out: 190 },
  { label: "Apr", in: 340, out: 95 },
  { label: "May", in: 460, out: 30 },
  { label: "Jun", in: 380, out: 10 },
  { label: "Jul", in: 290, out: 0 },
  { label: "Aug", in: 310, out: 0 },
  { label: "Sep", in: 260, out: 45 },
  { label: "Oct", in: 150, out: 140 },
  { label: "Nov", in: 90, out: 230 },
  { label: "Dec", in: 45, out: 295 },
];
const sum = (side: "in" | "out") => months.reduce((total, month) => total + month[side], 0);

const views = [
  { name: "Monthly", data: months },
  {
    name: "Yearly",
    data: [
      { label: "2022", in: 1480, out: 1590 },
      { label: "2023", in: 1820, out: 1710 },
      { label: "2024", in: 2140, out: 1560 },
      { label: "2025", in: sum("in"), out: sum("out") },
    ],
  },
];

export function MirrorHillsDemo() {
  return (
    <div className="mx-auto grid min-h-dvh w-full max-w-4xl place-items-center px-3 py-8 sm:px-8">
      <Playground
        of={MirrorHills}
        props={{ title: "The woodpile", views, names: ["stacked", "burned", "logs"] }}
        controls={{
          hill: { type: "color", value: "#e0561a" },
          water: { type: "color", value: "#7a5bb5" },
          height: { type: "range", min: 240, max: 520, step: 20, value: 360 },
        }}
      />
    </div>
  );
}
