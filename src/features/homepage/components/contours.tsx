// A made-up stretch of mountains as contour lines, worked out rather than drawn.

export type Land = {
  /** How many summits. */
  peaks: number;
  /** How many contour lines there are between the valley and the top. */
  lines: number;
  /** How broken the ground is, 0 to 10. */
  rough: number;
};
export const land: Land = { peaks: 4, lines: 18, rough: 4 };

const COLUMNS = 104;
const ROWS = 72;
export const WIDTH = 1040;
export const HEIGHT = 720;

// x, y, height and reach of each summit, the tallest first.
const summits = [
  [0.69, 0.3, 1, 0.2], [0.27, 0.62, 0.72, 0.17], [0.46, 0.2, 0.5, 0.13], [0.86, 0.74, 0.62, 0.15],
  [0.1, 0.2, 0.55, 0.14], [0.52, 0.86, 0.46, 0.12], [0.94, 0.12, 0.5, 0.12], [0.06, 0.88, 0.52, 0.14],
];

function heightAt(x: number, y: number, { peaks, rough }: Land) {
  // Bends the ground first, so no summit is a plain cone.
  const u = x + 0.05 * Math.sin(y * 9 + 1) + 0.022 * Math.sin(y * 21 + x * 8);
  const v = y + 0.05 * Math.sin(x * 8 + 2) + 0.022 * Math.sin(x * 19 - y * 7);
  let height = 0.1 * Math.sin(u * 5 + 1) * Math.cos(v * 4);
  for (const [px, py, tall, reach] of summits.slice(0, peaks)) {
    const d = Math.hypot((u - px) * 1.44, v - py) / reach;
    height += tall / (1 + d * d * 0.9) ** 1.25;
  }
  return height + rough * 0.0042 * (Math.sin(u * 31 + v * 17) + Math.sin(v * 37 - u * 13) + Math.sin(u * 53 + v * 41) * 0.6);
}

// Marching squares: the path along which the ground is exactly `level` high.
function pathAt(level: number, ground: number[][]) {
  const ends = new Map<string, [string, [number, number]][]>();
  const join = (a: [number, number], b: [number, number]) => {
    const [from, to] = [a.join(), b.join()];
    if (from === to) return;
    for (const [key, other, point] of [[from, to, b], [to, from, a]] as const) ends.set(key, [...(ends.get(key) ?? []), [other, point]]);
  };
  const S = WIDTH / COLUMNS;
  const between = (a: number, b: number) => (level - a) / (b - a);
  const round = (n: number) => Math.round(n * 10) / 10;
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLUMNS; x++) {
      const [a, b, c, d] = [ground[y][x], ground[y][x + 1], ground[y + 1][x + 1], ground[y + 1][x]];
      const cuts: [number, number][] = [];
      if (a > level !== b > level) cuts.push([round((x + between(a, b)) * S), y * S]);
      if (b > level !== c > level) cuts.push([(x + 1) * S, round((y + between(b, c)) * S)]);
      if (c > level !== d > level) cuts.push([round((x + between(d, c)) * S), (y + 1) * S]);
      if (d > level !== a > level) cuts.push([x * S, round((y + between(a, d)) * S)]);
      for (let i = 0; i + 1 < cuts.length; i += 2) join(cuts[i], cuts[i + 1]);
    }
  }
  // Follows each line from cell to cell; the open ones first, from the edge they start at.
  let path = "";
  const starts = [...ends.keys()].sort((a, b) => ends.get(a)!.length - ends.get(b)!.length);
  for (const start of starts) {
    if (!ends.get(start)!.length) continue;
    path += `M${start}L`;
    for (let at = start, next; (next = ends.get(at)!.pop()); at = next[0]) {
      const back = ends.get(next[0])!;
      back.splice(back.findIndex(([key]) => key === at), 1);
      path += `${next[1].join()} `;
    }
  }
  return path;
}

// Thin lines, every fourth one heavier, and the top ones in the accent colour.
export function ContourLines(props: Land) {
  const ground = Array.from({ length: ROWS + 1 }, (_, y) => Array.from({ length: COLUMNS + 1 }, (_, x) => heightAt(x / COLUMNS, y / ROWS, props)));
  const top = Math.max(...ground.flat());
  const paths = { thin: "", heavy: "", high: "" };
  for (let i = 0; i < props.lines; i++) {
    const share = (i + 0.5) / props.lines;
    paths[share > 0.66 ? "high" : i % 4 === 0 ? "heavy" : "thin"] += pathAt(0.03 + share * (top - 0.03), ground);
  }
  return (
    <g fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={paths.thin} stroke="var(--line)" strokeWidth="1" />
      <path d={paths.heavy} stroke="var(--line-heavy)" strokeWidth="1.3" />
      <path d={paths.high} stroke="var(--summit)" strokeWidth="1.3" />
    </g>
  );
}

// The page shows the same land in several places, so its lines are in the document once.
export function ContourSource() {
  return (
    <svg aria-hidden className="absolute size-0">
      <symbol id="contours" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="xMidYMid slice">
        <ContourLines {...land} />
      </symbol>
    </svg>
  );
}

export function Contours({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden className={`absolute inset-0 size-full ${className}`}>
      <use href="#contours" width="100%" height="100%" />
    </svg>
  );
}
