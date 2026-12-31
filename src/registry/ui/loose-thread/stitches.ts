// The picture, as a list of stitches. The scene is 1000 units tall and as wide as its box asks for.
export const HEIGHT = 1000;
// Numbers per stitch: both ends (4) · width, bend, distance along its thread, whether the ends dive into the cloth ·
// colour (3), gloss · colour of the shine (3), part · how much each end follows the head (2) and the tail (2).
export const STRIDE = 20;
// What the shader treats apart. The bird's stitches are in its own units, with its feet at 0, 0.
export const PART = { cloth: 0, raised: 1, bird: 2, eye: 3, star: 4, chalk: 5 };

export const { sin, cos, PI, floor, ceil, sqrt, min, max, abs, atan2, hypot } = Math;
const TAU = PI * 2;

type Point = [number, number];
type Colour = [number, number, number];
type Look = { colour: Colour; shine?: Colour; gloss?: number };
type Rig = (x: number, y: number) => [head: number, tail: number];

const hex = (code: string) => [1, 3, 5].map((i) => parseInt(code.slice(i, i + 2), 16) / 255) as Colour;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const blend = (a: Colour, b: Colour, t: number) => a.map((v, i) => mix(v, b[i], t)) as Colour;
const shade = (colour: Colour, by: number) => colour.map((v) => v * by) as Colour;
export const smooth = (from: number, to: number, x: number) => {
  const t = min(1, max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
// The same numbers always give the same answer, so a stitch stays as it was when the box changes size.
const chance = (a: number, b = 0, c = 0) => {
  const v = sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return v - floor(v);
};

export const GOLD = { colour: hex("#d9982b"), shine: hex("#ffe9a6"), gloss: 1.25 };
const CLOTH = hex("#8f2433");
const CREAM = hex("#f6e7d2");
const INK = hex("#15172a");

type Extra = { bend?: number; along?: number; dives?: boolean; part?: number; rig?: Rig };

class Stitches {
  list: number[] = [];
  get count() {
    return this.list.length / STRIDE;
  }
  add(a: Point, b: Point, width: number, look: Look, { bend = 0, along = 0, dives = true, part = PART.cloth, rig }: Extra = {}) {
    const [head0, tail0] = rig?.(...a) ?? [0, 0];
    const [head1, tail1] = rig?.(...b) ?? [0, 0];
    this.list.push(
      ...a, ...b, width, bend, along, dives ? 1 : 0,
      ...look.colour, look.gloss ?? 0.6, ...(look.shine ?? blend(look.colour, [1, 1, 1], 0.55)), part,
      head0, head1, tail0, tail1,
    );
  }
}

// The part of a line from a to b that is inside a shape, or nothing.
function clip(a: Point, b: Point, inside: (x: number, y: number) => boolean): [Point, Point] | undefined {
  const at = (t: number): Point => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const STEPS = 6;
  let from = -1, to = -1;
  for (let i = 0; i <= STEPS; i++)
    if (inside(...at(i / STEPS))) {
      if (from < 0) from = i;
      to = i;
    }
  if (from < 0 || from === to) return;
  const edge = (within: number, without: number) => {
    for (let i = 0; i < 5; i++) {
      const half = (within + without) / 2;
      if (inside(...at(half))) within = half;
      else without = half;
    }
    return within;
  };
  return [
    at(from ? edge(from / STEPS, (from - 1) / STEPS) : 0),
    at(to < STEPS ? edge(to / STEPS, (to + 1) / STEPS) : 1),
  ];
}

// Satin stitch: straight lanes side by side, each worked in lengths that start at different places.
function satin(
  pen: Stitches,
  inside: (x: number, y: number) => boolean,
  [left, top, right, bottom]: number[],
  angle: number,
  width: number,
  length: number,
  look: (x: number, y: number, luck: number) => Look,
) {
  const c = cos(angle), s = sin(angle);
  const corners = [[left, top], [right, top], [left, bottom], [right, bottom]];
  const us = corners.map(([x, y]) => x * c + y * s), vs = corners.map(([x, y]) => y * c - x * s);
  const gap = width * 0.86;
  for (let i = floor(min(...vs) / gap); i <= max(...vs) / gap; i++) {
    const start = chance(i, 7) * length;
    for (let j = floor((min(...us) - start) / length); j <= (max(...us) - start) / length; j++) {
      const luck = chance(i, j, 3), v = i * gap;
      const u0 = start + j * length - luck * 4, u1 = start + (j + 1) * length + 3 + chance(i, j) * 5;
      const line = clip([u0 * c - v * s, u0 * s + v * c], [u1 * c - v * s, u1 * s + v * c], inside);
      if (line) pen.add(...line, width, look((line[0][0] + line[1][0]) / 2, (line[0][1] + line[1][1]) / 2, luck));
    }
  }
}

// A French knot: thread wound round the needle.
function knot(pen: Stitches, x: number, y: number, r: number, look: Look, part = PART.cloth) {
  for (let i = 0; i < 9; i++) {
    const turn = i * 0.95 + x, out = r * (i < 5 ? 0.62 : 0.26);
    const at = (a: number): Point => [x + cos(a) * out, y + sin(a) * out * 0.92];
    pen.add(at(turn), at(turn + 1.5), r * 0.72, look, { bend: -out * 0.24, dives: false, along: i * 9, part });
  }
}

// One feather: barbs slanting out from the quill, worked from the tip back.
function feather(
  pen: Stitches,
  base: Point,
  angle: number,
  length: number,
  half: number,
  curve: number,
  look: (along: number, side: number, luck: number) => Look,
  rig: Rig,
  width = 3,
) {
  const quill = (t: number): Point => {
    const turn = angle + curve * t;
    return [base[0] + cos(turn) * length * t, base[1] + sin(turn) * length * t];
  };
  const count = ceil((length / width) * 0.95);
  const extra = { part: PART.bird, rig };
  for (let i = count; i >= 0; i--) {
    const t = i / count, turn = angle + curve * t * 1.6;
    const reach = half * sqrt(min(1, t * 5 + 0.25)) * sqrt(max(0, 1 - t ** 5));
    for (const side of [-1, 1]) {
      const luck = chance(i, side, length), [x, y] = quill(t);
      const out = reach * (0.94 + luck * 0.1), ahead = half * 0.95 + out * 0.3;
      const tip: Point = [x + cos(turn) * ahead - sin(turn) * out * side, y + sin(turn) * ahead + cos(turn) * out * side];
      pen.add([x, y], tip, width, look(t, side, luck), { ...extra, bend: side * out * 0.12 });
    }
  }
  for (let i = 0; i < 6; i++) pen.add(quill(i / 6), quill((i + 1.1) / 6), 1.7, look(0.2, 0, 0.9), extra);
}

const RIDGES = [660, 722, 800, 886];
const HILLS = ["#cf6d63", "#a8486a", "#6d3268", "#352552"].map(hex);
const ridge = (i: number, x: number) =>
  i > 3 ? HEIGHT + 60 : RIDGES[i] + 26 * sin(x * 0.0042 + i * 2.1 + 0.6) + 13 * sin(x * 0.0093 + i * 4.2) - (i ? 0 : 14 * cos(x * 0.0021));

function sewHills(pen: Stitches, side: number) {
  for (let i = 0; i < 4; i++) {
    // Each hill is a patchwork of fields. They share a colour, but their stitches run different ways, so each takes the light differently.
    const broad = 170 + i * 50;
    const field = (x: number, y: number) =>
      floor((x + (i % 2 ? 0.9 : -0.8) * (y - RIDGES[i]) + 26 * sin(y * 0.021 + i * 2)) / broad + chance(i, 4));
    // Long stitches underneath, so no cloth shows between the fields.
    satin(
      pen,
      (x, y) => abs(x) < side + 8 && y > ridge(i, x) + 1 && y < ridge(i + 1, x) + 9,
      [-side - 8, RIDGES[i] - 42, side + 8, min(HEIGHT + 12, (RIDGES[i + 1] ?? HEIGHT) + 44)],
      0.2, 13, 60,
      () => ({ colour: shade(HILLS[i], 0.62), gloss: 0.1 }),
    );
    for (let f = floor(-side / broad) - 2; f <= side / broad + 2; f++) {
      const middle = (f + 0.5 - chance(i, 4)) * broad;
      const angle = [1.15, 0.12, 2.2, 0.62, 1.75, 2.75][floor(abs(f * 5 + i * 2)) % 6] + chance(f, i) * 0.25;
      const tone = 0.84 + chance(f, i, 9) * 0.34;
      satin(
        pen,
        (x, y) => abs(x) < side + 8 && y > ridge(i, x) && y < ridge(i + 1, x) + 9 && field(x, y) === f,
        [middle - broad * 1.35, RIDGES[i] - 42, middle + broad * 1.35, min(HEIGHT + 12, (RIDGES[i + 1] ?? HEIGHT) + 44)],
        angle,
        3.7 + i * 0.35,
        30 + i * 4,
        (x, y, luck) => {
          // Darker where the next hill stands in front of it.
          const deep = smooth(-70, 6, y - ridge(i + 1, x));
          const colour = shade(blend(HILLS[i], HILLS[min(3, i + 1)], deep * 0.45), tone * (0.9 + luck * 0.2) * (1 - deep * 0.25));
          return { colour, shine: blend(colour, hex("#ffc9b0"), 0.6), gloss: 0.62 };
        },
      );
    }
    // A cord along the ridge, in small slanting stitches.
    for (let x = floor(-side / 7) * 7 - 7; x < side + 7; x += 7) {
      const colour = blend(HILLS[i], CREAM, 0.16 + chance(x, i) * 0.12);
      pen.add([x, ridge(i, x) + 2.5], [x + 12, ridge(i, x + 12) - 1.5], 4, { colour, gloss: 0.7 });
    }
  }
}

const PETALS = ["#f0a48e", "#f6e7d2", "#e8788a", "#9fb4d6"].map(hex);

// A wild flower on the front hills: a stem, looped leaves and knots.
function sewSprig(pen: Stitches, x: number, y: number, tall: number, seed: number) {
  const lean = (chance(seed, 1) - 0.5) * 0.5, petal = PETALS[floor(chance(seed, 2) * 4)];
  const stem: Look = { colour: blend(hex("#7f86b8"), hex("#c98a9c"), chance(seed, 3)), gloss: 0.7 };
  const at = (t: number): Point => [x + lean * tall * t * t, y - tall * t];
  const kind = floor(chance(seed, 5) * 3);
  for (let i = 0; i < 6; i++) pen.add(at(i / 6), at((i + 1.15) / 6), 2.6, stem);
  if (kind === 0) {
    // An umbel.
    const [tx, ty] = at(1);
    for (let i = 0; i < 7; i++) {
      const a = -PI / 2 + (i - 3) * 0.36, r = tall * (0.3 + 0.05 * chance(seed, i));
      const tip: Point = [tx + cos(a) * r, ty + sin(a) * r];
      pen.add([tx, ty], tip, 1.8, stem);
      knot(pen, ...tip, 4.6, { colour: petal, gloss: 0.8 });
    }
  } else if (kind === 1) {
    // A daisy: each petal is a pair of stitches.
    const [tx, ty] = at(1);
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * TAU + seed;
      const tip: Point = [tx + cos(a) * tall * 0.23, ty + sin(a) * tall * 0.2];
      for (const side of [-1, 1]) pen.add([tx, ty], tip, 3.8, { colour: petal, gloss: 0.8 }, { bend: side * 2 });
    }
    knot(pen, tx, ty, 6, { colour: hex("#7c2440"), gloss: 0.7 });
  } else {
    // A spike of small knots.
    for (let i = 0; i < 9; i++) {
      const [tx, ty] = at(0.45 + i * 0.07);
      knot(pen, tx + (i % 2 ? 1 : -1) * (6.5 - i * 0.6), ty, 4.4 - i * 0.2, { colour: blend(petal, CREAM, i / 14), gloss: 0.8 });
    }
  }
  for (const side of [-1, 1]) {
    const [bx, by] = at(0.22 + 0.12 * side);
    const tip: Point = [bx + side * tall * 0.24, by - tall * 0.2];
    for (const bend of [-3, 0, 3]) pen.add([bx, by], tip, 2.8, stem, { bend });
  }
}

// The bird.
const rig: Rig = (x, y) => [
  smooth(0, 62, (x + 46) * -0.55 + (y + 116) * -0.83),
  smooth(0, 60, (x - 66) * 0.9 + (y + 92) * 0.42),
];
export const BEAK: Point = [-170, -166];
export const EYE: Point = [-101, -190];

function curve(points: Point[]) {
  const line: Point[] = [];
  points.forEach((b, i) => {
    const n = points.length, a = points[(i + n - 1) % n], c = points[(i + 1) % n], d = points[(i + 2) % n];
    for (let t = 0; t < 1; t += 0.125)
      line.push([0, 1].map((k) =>
        0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3),
      ) as Point);
  });
  return (x: number, y: number) => {
    let inside = false;
    line.forEach(([ax, ay], i) => {
      const [bx, by] = line[(i + 1) % line.length];
      if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
    });
    return inside;
  };
}

const BLUE = hex("#5fa8ff"), TEAL = hex("#3fe0c5"), VIOLET = hex("#b183ff");

function sewBird(pen: Stitches) {
  // Legs.
  for (const [x, foot] of [[-16, -26], [16, 10]]) {
    for (const off of [-1.6, 1.6]) pen.add([x + off, -16], [foot + off, 26], 4.2, { colour: hex("#2a2436") }, { part: PART.bird });
    for (const toe of [-20, -9, 13]) pen.add([foot, 24], [foot + toe, 30], 4, { colour: hex("#352d42") }, { part: PART.bird });
  }

  // Head and body in long and short stitch, which follows the way the feathers lie.
  const inside = curve([
    [-126, -183], [-117, -204], [-94, -219], [-68, -214], [-46, -192], [-22, -160], [22, -132], [66, -108], [100, -88], [98, -64],
    [70, -34], [34, -10], [-12, -2], [-52, -14], [-84, -44], [-101, -84], [-106, -122], [-112, -150], [-126, -166],
  ]);
  const FLOW = [
    [-120, -180, 1, 0.1], [-90, -212, 1, 0.15], [-60, -196, 0.7, 0.75], [-95, -165, 0.6, 0.8], [-98, -120, 0.2, 1], [-88, -60, 0.45, 0.9],
    [-50, -20, 0.95, 0.4], [-20, -150, 0.85, 0.55], [50, -110, 0.9, 0.42], [0, -60, 0.9, 0.45], [30, -14, 1, -0.3], [80, -60, 0.95, -0.1],
  ];
  const flow = (x: number, y: number) => {
    let dx = 0, dy = 0;
    for (const [fx, fy, vx, vy] of FLOW) {
      const near = 1 / (((x - fx) ** 2 + (y - fy) ** 2) ** 1.2 + 40);
      dx += vx * near;
      dy += vy * near;
    }
    return atan2(dy, dx);
  };
  const plumage = (x: number, y: number, luck: number): Look => {
    // White below a line across the breast, black above it.
    const white = y + 12 * sin(x * 0.05) + (luck - 0.5) * 16 > mix(-80, -66, smooth(-90, 60, x)) && x < 74;
    if (white) {
      const low = smooth(-60, 0, y + x * 0.1);
      return { colour: shade(blend(hex("#fff6e8"), hex("#c9a9bd"), low * 0.7), 1.02 + luck * 0.12), shine: hex("#fffaf0"), gloss: 0.5 };
    }
    return {
      colour: shade(blend(INK, hex("#26284a"), luck * 0.7), 1),
      shine: blend(blend(VIOLET, BLUE, smooth(-210, -140, y)), hex("#7e8bd8"), 0.35),
      gloss: 0.62,
    };
  };
  for (const [width, length, count] of [[8, 22, 900], [3, 21, 3600]] as const) {
    const lines: [Point, Point, Look][] = [];
    for (let i = 0; i < count; i++) {
      // Spreads evenly, with no clumps and no gaps.
      const x = -130 + 235 * ((0.5 + i * 0.7548776662) % 1), y = -222 + 224 * ((0.5 + i * 0.5698402909) % 1);
      if (!inside(x, y)) continue;
      const turn = flow(x, y), luck = chance(i, width), l = length * (0.35 + luck * 0.3);
      const line = clip([x - cos(turn) * l, y - sin(turn) * l], [x + cos(turn) * l, y + sin(turn) * l], inside);
      if (!line) continue;
      const look = plumage(x, y, chance(i, 5));
      lines.push([...line, width > 5 ? { ...look, colour: shade(look.colour, 0.8), gloss: 0.1 } : look]);
    }
    // From the tail up, so each stitch lies over the one behind it.
    lines.sort((a, b) => b[0][0] + b[0][1] * 0.6 - a[0][0] - a[0][1] * 0.6);
    for (const [a, b, look] of lines) pen.add(a, b, width, look, { part: PART.bird, rig, bend: 0.6 });
  }

  // Beak.
  const beak = curve([[-121, -190], [-140, -186], [-160, -176], [-174, -163], [-158, -165], [-138, -165], [-119, -164]]);
  for (let i = 0; i < 9; i++) {
    const y = -188 + i * 3, line = clip([-118, y], [-176, y + 13 - i], beak);
    if (line) pen.add(...line, 3.6, { colour: shade(hex(i < 5 ? "#3d3b52" : "#26243a"), 0.9 + chance(i) * 0.2), shine: hex("#c9d0f0"), gloss: 0.9 }, { part: PART.bird, rig: () => [1, 0] });
  }

  // Eye: a pale ring round a dark knot, with a glint. The shader closes it.
  const eye = { part: PART.eye, rig: () => [1, 0] as [number, number] };
  for (let i = 0; i < 12; i++) {
    const at = (a: number): Point => [EYE[0] + cos(a) * 8, EYE[1] + sin(a) * 8];
    pen.add(at((i / 12) * TAU), at(((i + 1.3) / 12) * TAU), 2.3, { colour: hex("#c79a86"), gloss: 0.5 }, { ...eye, dives: false, bend: -0.8 });
  }
  for (let i = -3; i <= 3; i++) {
    const h = sqrt(max(0, 46 - i * i * 4.4));
    pen.add([EYE[0] + i * 2, EYE[1] - h], [EYE[0] + i * 2, EYE[1] + h], 2.9, { colour: hex("#0a0912"), shine: hex("#7a86c8"), gloss: 0.6 }, eye);
  }
  pen.add([EYE[0] - 4.8, EYE[1] - 2.6], [EYE[0] - 0.2, EYE[1] - 4.4], 4, { colour: [1, 1, 1], gloss: 1 }, eye);
}

// Tail and wing, which lie over the rim of the nest.
function sewWing(pen: Stitches) {
  // Tail: long feathers, green turning to violet at the tips.
  for (const [angle, length, half] of [[0.62, 176, 10], [0.24, 190, 10], [0.55, 216, 11], [0.31, 230, 11], [0.48, 252, 12], [0.4, 268, 13]])
    feather(pen, [84, -84], angle, length, half, 0.1, (t, side, luck) => ({
      colour: shade(blend(hex("#12363f"), hex("#2a2358"), smooth(0.5, 0.95, t)), 0.85 + luck * 0.35 + side * 0.12),
      shine: blend(blend(TEAL, BLUE, smooth(0.3, 0.7, t)), VIOLET, smooth(0.65, 1, t)),
      gloss: 0.95,
    }), rig, 3.1);

  // Wing, from the longest feathers up to the small ones at the shoulder.
  const wing = (row: [number, number, number, number, number][], dark: string, light: string, shine: Colour, gloss: number, width: number) => {
    for (const [x, y, angle, length, half] of row)
      feather(pen, [x, y], angle, length, half, -0.12, (t, side, luck) => ({
        colour: shade(blend(hex(dark), hex(light), smooth(0, 1, t) * 0.5 + (side < 0 ? 0.4 : 0)), 0.88 + luck * 0.24),
        shine,
        gloss,
      }), rig, width);
  };
  wing([[-6, -70, 0.36, 118, 8], [-4, -78, 0.38, 132, 9], [0, -86, 0.41, 142, 9], [4, -94, 0.45, 146, 10]], "#101a38", "#233f86", BLUE, 0.9, 2.8);
  wing([[-34, -72, 0.4, 74, 10], [-26, -84, 0.42, 82, 11], [-16, -96, 0.46, 88, 11], [-4, -106, 0.5, 86, 11]], "#1a3f94", "#3f86dc", hex("#a9e2ff"), 0.95, 2.8);
  wing([[-54, -82, 0.42, 48, 10], [-44, -94, 0.46, 52, 11], [-32, -106, 0.5, 54, 11], [-18, -116, 0.52, 52, 10]], "#14223f", "#1f5a74", TEAL, 0.9, 2.6);
  // The white patch over the shoulder.
  for (const [x, y, length] of [[-68, -98, 40], [-63, -106, 48], [-55, -114, 55], [-45, -121, 60], [-33, -127, 60]])
    feather(pen, [x, y], 0.5, length, 9.5, 0, (t, side, luck) => ({
      colour: shade(blend(CREAM, hex("#e2cdd4"), t * 0.3 + (side > 0 ? 0.3 : 0)), 1.06 + luck * 0.08), shine: hex("#ffffff"), gloss: 0.55,
    }), rig, 2.8);
}

export type Picture = ReturnType<typeof sew>;

// Everything that does not change while it plays, for a scene this wide.
export function sew(width: number) {
  const roomy = smooth(462, 1350, width);
  const size = mix(0.68, 1.08, roomy);
  const bird = { x: width * mix(0.53, 0.63, roomy), y: mix(774, 706, roomy), size };
  const sun = { x: width * mix(0.19, 0.215, roomy), y: mix(478, 512, roomy), r: 98 * mix(0.74, 1.08, roomy) };
  const half = width / 2;

  // What lies on the cloth. Hills are sewn around the middle, so they stay put when the width changes.
  const back = new Stitches();
  const ground = (x: number) => ridge(0, x - half);
  // Running stitch in rings round the sun, close to the colour of the cloth, so that text reads well on it.
  for (let r = sun.r + 62, i = 0; r < hypot(max(sun.x, width - sun.x), sun.y) + 40; r += 38, i++) {
    const count = floor((r * TAU) / 31);
    for (let j = 0; j < count; j++) {
      const a = ((j + chance(i, j) * 0.14 + (i % 2) / 2) / count) * TAU, long = 15 / r;
      const at = (a: number): Point => [sun.x + cos(a) * r, sun.y + sin(a) * r];
      const [x, y] = at(a);
      if (x < -20 || x > width + 20 || y < -20 || y > ground(x) + 12) continue;
      back.add(at(a), at(a + long), 2.9, { colour: blend(CLOTH, hex("#d9615f"), 0.2 + 0.5 * smooth(520, 0, r - sun.r)), shine: hex("#ff9d8c"), gloss: 0.12 + 0.34 * smooth(520, 0, r - sun.r) });
    }
  }
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * TAU, from = sun.r + 18, to = sun.r + (i % 2 ? 32 : 44);
    back.add([sun.x + cos(a) * from, sun.y + sin(a) * from], [sun.x + cos(a) * to, sun.y + sin(a) * to], 4.2, { colour: hex("#f0a48e"), gloss: 0.8 });
  }
  // Stars in silver thread. They hardly show by day.
  for (let i = 0; i < width / 34; i++) {
    const x = ((i * 0.61803 + 0.13) % 1) * width, y = 40 + chance(i, 21) * 540;
    if (hypot(x - sun.x, y - sun.y) < sun.r + 80 || y > ground(x) - 40) continue;
    // Only small ones in the middle, where a headline goes.
    const open = abs(x / width - 0.5) > 0.33 || y > 400;
    const r = 5 + chance(i, 22) ** 3 * (open ? 13 : 2), points = r > 9 ? 4 : 2;
    for (let j = 0; j < points; j++) {
      const a = (j / points) * PI + 0.2, long = j % 2 ? r * 0.55 : r;
      back.add([x - cos(a) * long, y - sin(a) * long], [x + cos(a) * long, y + sin(a) * long], 2.4, { colour: hex("#b03844"), shine: hex("#dfe6ff"), gloss: 0.22 }, { part: PART.star });
    }
  }
  // The chalk line the sun was sewn along.
  const pitch = 5.4 * mix(0.8, 1, roomy);
  const spiral = (length: number): Point => {
    const r = sqrt((length * pitch) / PI), a = (r / pitch) * TAU;
    return [sun.x + cos(a) * r, sun.y + sin(a) * r];
  };
  const total = (PI * sun.r * sun.r) / pitch;
  for (let l = 0; l < total; l += 17)
    back.add(spiral(l), spiral(l + 9), 1.5, { colour: hex("#f3c9bd") }, { part: PART.chalk });
  const hills = new Stitches();
  sewHills(hills, half);
  for (let i = floor(-half / 46); i <= half / 46; i++) {
    const near = i % 3 !== 0, x = i * 46 + chance(i, 31) * 34, row = near ? 3 : 2;
    const y = ridge(row, x) + (near ? 42 + chance(i, 32) * 62 : 30);
    if (chance(i, 33) < 0.82) sewSprig(hills, x, y, (near ? 52 : 30) + chance(i, 34) * (near ? 44 : 16), i);
  }
  for (let i = 0; i < hills.list.length; i += STRIDE) {
    hills.list[i] += half;
    hills.list[i + 2] += half;
  }

  // The sun: one gold thread wound in a spiral, held down by small red stitches. `ends` has how much thread each stitch needs.
  const gold = new Stitches();
  const goldEnds: number[] = [];
  const STEP = 6.5;
  for (let l = 0, i = 0; l < total; l += STEP, i++) {
    const a = spiral(l), b = spiral(min(total, l + STEP + 0.8));
    gold.add(a, b, pitch * 1.12, GOLD, { along: l, dives: false });
    goldEnds.push(l + STEP);
    if (i % 4 === 3) {
      const [x, y] = spiral(l - STEP * 2), far = hypot(x - sun.x, y - sun.y) || 1, ux = (x - sun.x) / far, uy = (y - sun.y) / far;
      gold.add([x - ux * pitch * 0.62, y - uy * pitch * 0.62], [x + ux * pitch * 0.62, y + uy * pitch * 0.62], 2, { colour: hex("#a3372a"), gloss: 0.5 });
      goldEnds.push(l + STEP);
    }
  }

  // The branch: cords laid along it, bound across.
  const branch = new Stitches();
  const limb = (from: Point, to: Point, sag: number, thick: number, thin: number) => {
    const long = hypot(to[0] - from[0], to[1] - from[1]), count = ceil(long / 3.1);
    const at = (t: number): Point => [mix(from[0], to[0], t), mix(from[1], to[1], t) + sag * 4 * t * (1 - t) + 4 * sin(t * 17) * size];
    for (let i = 0; i < count; i++) {
      const t = i / count, [x, y] = at(t), [nx, ny] = at(t + 0.01);
      const turn = atan2(ny - y, nx - x) + PI / 2 + 0.35, r = mix(thick, thin, t ** 0.8) / 2, luck = chance(i, long);
      branch.add([x - cos(turn) * r, y - sin(turn) * r], [x + cos(turn) * r, y + sin(turn) * r], 4.1, {
        colour: shade(blend(hex("#4a2740"), hex("#7b4658"), luck * 0.8), 1), shine: hex("#f2b3a4"), gloss: 0.5,
      }, { part: PART.raised });
    }
    return at;
  };
  const perch = bird.y + 38 * size;
  const bud = (x: number, y: number) => {
    for (const [dx, dy] of [[0, 0], [7, -5], [-6, -6]]) knot(branch, x + dx * size, y + dy * size, 6.4 * size, { colour: blend(hex("#e8788a"), CREAM, chance(x, dx) * 0.6), gloss: 0.8 }, PART.raised);
  };
  const main = limb([width + 40, perch - mix(64, 118, roomy)], [bird.x - 178 * size, perch - 8 * size], 34 * size, 30 * size, 7 * size);
  const twigs: [number, number, number][] = [[0.3, 74, -84], [0.46, -26, 66], [0.86, -44, -40], [0.93, -34, 40]];
  for (const [t, dx, dy] of twigs) {
    const from = main(t), to: Point = [from[0] + dx * size, from[1] + dy * size];
    // Too thin to bind: two threads side by side.
    for (const off of [-1.8, 1.8])
      for (let i = 0; i < 5; i++) {
        const at = (t: number): Point => [mix(from[0], to[0], t) + (off + 9 * sin(t * PI)) * size, mix(from[1], to[1], t) + off * size];
        branch.add(at(i / 5), at((i + 1.2) / 5), 4.4 * size, { colour: hex("#6a3a50"), shine: hex("#f2b3a4"), gloss: 0.5 }, { part: PART.raised });
      }
    bud(...to);
  }
  bud(...main(1));

  // The nest: gold thread wound into a bowl. Its near side goes over the bird, its far side behind.
  const nest = { back: new Stitches(), front: new Stitches(), backEnds: [] as number[], frontEnds: [] as number[] };
  const LOOPS = 30;
  const wind = (length: number): Point => {
    const full = length / total, a = full * LOOPS * TAU + 2.4, loop = full * LOOPS;
    // Each loop lies a little differently on the ones below, and the bowl widens as it fills.
    const r = 70 + 34 * full + 13 * sin(loop * 2.4) + 5 * sin(a * 2.3), tilt = 0.09 * sin(loop * 3.7);
    const y = 24 - 40 * full + 9 * sin(loop * 5.1) - 16 * full * abs(cos(a)) + sin(a) * r * 0.2 + cos(a) * r * tilt;
    return [bird.x + (cos(a) * r + 6 * sin(loop * 1.9) + 4) * size, bird.y + y * size];
  };
  const count = LOOPS * 44;
  for (let i = 0; i < count; i++) {
    const from = (i / count) * total, a = wind(from), b = wind(((i + 1.12) / count) * total);
    const near = sin((i / count) * LOOPS * TAU + 2.4) > 0, luck = chance(floor((i / count) * LOOPS), 8);
    (near ? nest.front : nest.back).add(a, b, 5 * mix(0.8, 1.05, roomy), {
      ...GOLD, colour: shade(GOLD.colour, near ? 0.8 + luck * 0.4 : 0.45 + luck * 0.2), gloss: near ? 1.25 : 0.7,
    }, { along: i * 13, dives: false, part: PART.raised });
    (near ? nest.frontEnds : nest.backEnds).push(((i + 1) / count) * total);
  }

  const magpie = new Stitches();
  const wing = new Stitches();
  sewBird(magpie);
  sewWing(wing);
  return { width, bird, sun, total, spiral, wind, goldWidth: pitch, back, hills, gold, goldEnds, branch, nest, magpie, wing };
}

