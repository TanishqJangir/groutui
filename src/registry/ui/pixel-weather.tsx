"use client";

import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

// Everything is measured in cells, the square pixels the card is drawn in.
const W = 276;
const H = 284;
const SHORE = 141;
const LAND = 216;
const CHART = 218;
const DAY = 24;
const FIRST_BAR = 23;
const PITCH = 10;

const { abs, ceil, cos, exp, floor, hypot, max, min, round, sin, PI } = Math;
const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (x: number, y = 0) => {
  const n = sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - floor(n);
};

type Point = [x: number, y: number];

// Four colours from ink to light, then the page behind the card.
const PALETTES = [
  ["#0a1628", "#1a3b61", "#6194ac", "#f9e6b2", "#172e47"], // night
  ["#1c2140", "#7d4866", "#e58f7c", "#ffdfb4", "#dda293"], // first light
  ["#263049", "#c45459", "#faa47c", "#ffe9c3", "#f5cba9"], // morning
  ["#1c404a", "#4f9585", "#f4c38a", "#fff1cb", "#f3dcaf"], // 8 am
  ["#133e49", "#168a94", "#85cec4", "#fff2ce", "#f0e3b9"], // late morning
  ["#103a4c", "#1576a9", "#76c4cc", "#fff6da", "#ebe3c0"], // noon
  ["#17394a", "#2b7294", "#85babc", "#fbefd4", "#d9d5b8"], // clouding over
  ["#13222b", "#35565e", "#83a29c", "#ebe7c8", "#93a79b"], // rain
  ["#14272b", "#36625e", "#9bae85", "#f4eabd", "#aeb78e"], // clearing
  ["#1a3037", "#2c7a73", "#ecb55a", "#ffe196", "#eecf92"], // bright spells
  ["#2b1a20", "#a9362a", "#f3923b", "#ffe195", "#f1b871"], // sunset
  ["#151c2f", "#325071", "#e17a65", "#ffdaa3", "#c88872"], // dusk
  ["#22303f", "#5d7f9b", "#b4cbd8", "#ffffff", "#dde7ec"], // snow
];

const ICONS = ["sun", "drop", "moon", "cloud", "flake"] as const;
type Icon = (typeof ICONS)[number];
type Hour = { temp: number; sky: string; icon: Icon; palette: number };
const at = (temp: number, sky: string, icon: Icon, palette: number): Hour => ({ temp, sky, icon, palette });

// The day shown without a `location`.
const HOURS: Hour[] = [
  at(7, "Clear night", "moon", 0),
  at(7, "Clear night", "moon", 0),
  at(6, "Clear night", "moon", 0),
  at(6, "Clear night", "moon", 0),
  at(6, "Clear night", "moon", 0),
  at(5, "Clear night", "moon", 0),
  at(6, "First light", "sun", 1),
  at(7, "Morning mist", "sun", 2),
  at(9, "Sunny", "sun", 3),
  at(11, "Sunny", "sun", 4),
  at(13, "Sunny", "sun", 4),
  at(15, "Sunny", "sun", 5),
  at(17, "Sunny", "sun", 5),
  at(18, "Clouding over", "sun", 6),
  at(18, "Clouding over", "sun", 6),
  at(14, "Heavy rain", "drop", 7),
  at(13, "Heavy rain", "drop", 8),
  at(12, "Clearing", "sun", 8),
  at(12, "Bright spells", "sun", 9),
  at(11, "Sunset 8:02 pm", "sun", 10),
  at(10, "Sunset 8:02 pm", "sun", 11),
  at(9, "Clear night", "moon", 0),
  at(8, "Clear night", "moon", 0),
  at(8, "Clear night", "moon", 0),
];

const hourName = (h: number) => (h === 0 ? "12 am" : h === 12 ? "Noon" : `${h % 12} ${h < 12 ? "am" : "pm"}`);

// What the scene looks like at an hour; the hours between are blended.
const LOOK = ["top", "low", "puff", "hi", "storm", "rain", "stars", "mist", "lit", "snow", "rock", "land", "birds", "thunder", "flakes", "veil"] as const;
type Look = Record<(typeof LOOK)[number], number>;
const NIGHT = [0.3, 1.2, 0, 1, 0, 0, 1, 0, 1, 1.9, 0.35, 0.2, 0];
const LOOKS: [hour: number, ...values: number[]][] = [
  [0, ...NIGHT],
  [5, ...NIGHT],
  [6, 0.85, 1.9, 0.3, 2.2, 0, 0, 0.25, 0.5, 1, 2, 0.9, 0.35, 0],
  [7, 1, 2, 0.3, 3, 0, 0, 0, 1, 0, 1.9, 0.9, 0.55, 1],
  [8, 1, 2, 0.5, 3, 0, 0, 0, 0.5, 0, 2.3, 0.95, 0.5, 1],
  [10, 1, 2, 1, 3, 0, 0, 0, 0, 0, 2.75, 1, 0.45, 0],
  [12, 1, 2, 1, 3, 0, 0, 0, 0, 0, 2.8, 1, 0.45, 0],
  [13, 1, 2, 1, 2.7, 0.45, 0, 0, 0, 0, 2.4, 1, 0.45, 0],
  [14, 1, 2, 0.7, 2.3, 0.85, 0, 0, 0.2, 0, 1.7, 1, 0.4, 0],
  [15, 0.9, 2, 0, 2, 1, 1, 0, 0.3, 0, 1.15, 0.95, 0.3, 0, 1],
  [16, 0.9, 2, 0, 2, 1, 0.9, 0, 0.3, 0, 1.15, 0.95, 0.3, 0, 1],
  [17, 1, 2, 0.2, 2.2, 0.8, 0.12, 0, 0.3, 0, 1.4, 1, 0.3, 0],
  [18, 1, 2, 1, 2.8, 0, 0, 0, 0, 0.35, 2.1, 0.85, 0.4, 0],
  [19, 1, 2, 0.95, 2.6, 0, 0, 0, 0, 1, 1.5, 1, 0.35, 1],
  [20, 0.75, 1.95, 0.75, 2.15, 0, 0, 0.45, 0, 1, 1.2, 0.95, 0.3, 0.6],
  [21, ...NIGHT],
  [24, ...NIGHT],
];

function lookAt(looks: typeof LOOKS, hour: number): Look {
  const next = max(1, looks.findIndex(([h]) => h >= hour));
  const [a, b] = [looks[next - 1], looks[next]];
  const t = clamp((hour - a[0]) / (b[0] - a[0]));
  return Object.fromEntries(LOOK.map((key, i) => [key, mix(a[i + 1] ?? 0, b[i + 1] ?? 0, t)])) as Look;
}

type Day = {
  hours: Hour[];
  looks: Look[];
  // The same moment on the sample day, whose sun rises at 6 am and sets at 8 pm.
  solar: (hour: number) => number;
  // False while there is no weather to show yet.
  known: boolean;
};

const SAMPLE: Day = { hours: HOURS, looks: HOURS.map((_, h) => lookAt(LOOKS, h)), solar: (h) => h, known: true };

// The sample day without its storm.
const CLEAR = LOOKS.filter(([h]) => h < 13 || h > 17);

const blankDay = (message: string): Day => ({
  hours: HOURS.map(() => at(0, message, "sun", 5)),
  looks: HOURS.map(() => lookAt(CLEAR, 12)),
  // The sun clear of the message.
  solar: () => 14,
  known: false,
});
const LOADING = blankDay("Loading…");

// WMO weather codes: https://open-meteo.com/en/docs
const NAMES: Record<number, string> = {
  2: "Partly cloudy", 3: "Overcast", 45: "Fog", 48: "Freezing fog",
  51: "Light drizzle", 53: "Drizzle", 55: "Heavy drizzle", 56: "Icy drizzle", 57: "Icy drizzle",
  61: "Light rain", 63: "Rain", 65: "Heavy rain", 66: "Freezing rain", 67: "Freezing rain",
  71: "Light snow", 73: "Snow", 75: "Heavy snow", 77: "Snow grains",
  80: "Light showers", 81: "Showers", 82: "Heavy showers", 85: "Snow showers", 86: "Heavy snow",
  95: "Thunderstorm", 96: "Thunder and hail", 99: "Thunder and hail",
};
const isSnow = (code: number) => (code >= 71 && code <= 77) || code === 85 || code === 86;
const isWet = (code: number) => code >= 51 && !isSnow(code);

function under(code: number, look: Look, dark: boolean): Look {
  if (code === 0) return { ...look, puff: look.puff * 0.35 };
  if (code === 1) return { ...look, puff: look.puff * 0.7 };
  if (code === 2) return dark ? { ...look, puff: 0.7, hi: 1.7, stars: 0.6 } : look;
  const grey = { ...look, stars: 0, birds: 0, puff: 0, veil: 1, snow: min(look.snow, 1.5) };
  if (code === 3) return { ...grey, puff: dark ? 0 : 0.6, hi: 2.2, storm: 0.8 };
  if (code < 50) return { ...grey, storm: 0.55, mist: dark ? 0.35 : 1 };
  if (isSnow(code)) return { ...grey, storm: 0.85, snow: dark ? 1.9 : 2.7, flakes: code === 75 || code === 86 ? 1 : code === 73 || code === 85 ? 0.65 : 0.35 };
  if (code >= 95) return { ...grey, storm: 1, rain: 1, thunder: 1 };
  if (code < 60) return { ...grey, storm: 0.9, rain: 0.25 };
  return { ...grey, storm: 1, rain: [65, 67, 82].includes(code) ? 1 : [63, 81].includes(code) ? 0.7 : 0.4 };
}

const toHours = (iso: string) => Number(iso.slice(11, 13)) + Number(iso.slice(14, 16)) / 60;
const clockTime = (iso: string) => {
  const h = Number(iso.slice(11, 13));
  return `${h % 12 || 12}:${iso.slice(14, 16)} ${h < 12 ? "am" : "pm"}`;
};

function makeDay(temps: number[], codes: number[], daylight: number[], sunrise: string, sunset: string): Day {
  const rise = clamp(toHours(sunrise), 1.5, 11.5);
  const set = clamp(toHours(sunset), 12.5, 22.5);
  // Near the poles there may be no sunrise or sunset at all.
  const polar = sunrise.slice(0, 10) !== sunset.slice(0, 10) || sunrise === sunset;
  const marks: Point[] = !polar
    ? [[0, 0], [rise - 1, 5], [rise, 6], [set, 20], [set + 1, 21], [24, 24]]
    : daylight[12]
      ? [[0, 7], [24, 19]]
      : [[0, 0], [11.9, 5], [12, 21], [24, 24]];
  const solar = (hour: number) => heightAt(marks, hour);

  const hours = temps.map((degrees, h): Hour => {
    const code = codes[h];
    const s = solar(h);
    const dark = s < 5.5 || s > 20.5;
    const fair = code <= 2;
    let sky = NAMES[code] ?? (dark ? (code ? "Mostly clear" : "Clear night") : code ? "Mostly sunny" : "Sunny");
    if (fair && !polar && h === round(toHours(sunrise))) sky = `Sunrise ${clockTime(sunrise)}`;
    if (fair && !polar && h === round(toHours(sunset))) sky = `Sunset ${clockTime(sunset)}`;
    const icon = isSnow(code) ? "flake" : isWet(code) ? "drop" : !fair ? "cloud" : dark ? "moon" : "sun";
    const byTime = s < 6.5 ? 1 : s < 7.5 ? 2 : s < 8.5 ? 3 : s < 10.5 ? 4 : s < 17 ? 5 : s < 18.5 ? 9 : s < 19.5 ? 10 : 11;
    const low = s < 7.5 || s > 18.5;
    const palette = dark ? 0 : isSnow(code) ? 12 : code >= 60 ? 7 : isWet(code) ? 8 : !fair && !low ? 6 : byTime;
    // `|| 0` turns -0 into 0.
    return at(round(degrees) || 0, sky, icon, palette);
  });
  const looks = hours.map((_, h) => {
    const s = solar(h);
    return under(codes[h], lookAt(CLEAR, s), s < 5.5 || s > 20.5);
  });
  return { hours, looks, solar, known: true };
}

type Report = { place: string; hour: number; day: Day };

async function readWeather(location: string, signal: AbortSignal): Promise<Report | null> {
  const read = async (url: string) => {
    const reply = await fetch(url, { signal });
    if (!reply.ok) throw new Error(`Open-Meteo answered ${reply.status}`);
    return reply.json();
  };
  const found = await read(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(location)}`);
  const spot = found.results?.[0];
  if (!spot) return null;
  const { current, hourly, daily } = await read(
    `https://api.open-meteo.com/v1/forecast?latitude=${spot.latitude}&longitude=${spot.longitude}` +
      "&current=weather_code&hourly=temperature_2m,weather_code,is_day&daily=sunrise,sunset&timezone=auto&forecast_days=1",
  );
  const { temperature_2m: temps, weather_code: codes } = hourly;
  if (![temps, codes].every((list) => list?.length === DAY && list.every(Number.isFinite))) throw new Error("Open-Meteo sent an incomplete day");
  return {
    place: spot.name,
    hour: floor(toHours(current.time)),
    day: makeDay(temps, codes, hourly.is_day, daily.sunrise[0], daily.sunset[0]),
  };
}

// Where the sun stands from 5 am, and the moon from 8 pm, hour by hour.
const SUN_PATH: Point[] = [
  [12, 140], [22, 122], [33, 104], [45, 89], [62, 72], [75, 60], [88, 51], [107, 40], [120, 40],
  [130, 45], [140, 56], [150, 70], [160, 83], [168, 94], [174, 103], [179, 118], [183, 145],
];
const MOON_PATH: Point[] = [
  [33, 112], [56, 86], [73, 65], [84, 53], [97, 45], [110, 41], [126, 41], [142, 47], [156, 60], [168, 82], [178, 118],
];
function along(path: Point[], i: number): Point | null {
  if (i < 0 || i > path.length - 1) return null;
  const a = floor(i);
  const b = min(a + 1, path.length - 1);
  return [mix(path[a][0], path[b][0], i - a), mix(path[a][1], path[b][1], i - a)];
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const threshold = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

// The middle of the brush for each digit, in a box of 32 by 62.
const LOOP: Point[] = [[10, 4], [22, 4], [28, 10], [28, 52], [22, 58], [10, 58], [4, 52], [4, 10], [10, 4]];
const SIX: Point[] = [[27, 9], [22, 4], [10, 4], [4, 10], [4, 52], [10, 58], [22, 58], [28, 52], [28, 34], [22, 28], [4, 28]];
const STROKES: Point[][][] = [
  [LOOP, [[16, 27], [16, 35]]],
  [[[10, 11], [16, 5], [16, 58]], [[4, 58], [28, 58]]],
  [[[4, 14], [4, 10], [10, 4], [22, 4], [28, 10], [28, 22], [4, 52], [4, 58], [28, 58]]],
  [[[4, 10], [10, 4], [22, 4], [28, 10], [28, 24], [22, 30], [13, 30]], [[22, 30], [28, 36], [28, 52], [22, 58], [10, 58], [4, 52]]],
  [[[22, 4], [4, 45], [28, 45]], [[22, 32], [22, 58]]],
  [[[28, 4], [4, 4], [4, 27], [22, 27], [28, 33], [28, 52], [22, 58], [10, 58], [4, 52]]],
  [SIX],
  [[[4, 11], [4, 4], [28, 4], [28, 20], [14, 58]]],
  [LOOP, [[4, 24], [9, 30], [23, 30], [28, 24]], [[4, 36], [9, 30]], [[23, 30], [28, 36]]],
  [SIX.map(([x, y]): Point => [32 - x, 62 - y])],
];

function toSegment(x: number, y: number, [ax, ay]: Point, [bx, by]: Point) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1));
  return hypot(x - ax - dx * t, y - ay - dy * t);
}

function drawGlyphs() {
  return STROKES.map((strokes) => {
    const cells = new Uint8Array(32 * 62);
    for (let y = 0; y < 62; y++)
      for (let x = 0; x < 32; x++)
        for (const line of strokes)
          for (let i = 1; i < line.length; i++)
            if (toSegment(x + 0.5, y + 0.5, line[i - 1], line[i]) < 4.15) cells[y * 32 + x] = 1;
    return cells;
  });
}

// Soft noise that repeats every 256 cells.
function makeNoise() {
  const out = new Float32Array(65536);
  for (const [size, weight] of [[32, 0.5], [16, 0.27], [8, 0.15], [4, 0.08]]) {
    const n = 256 / size;
    for (let y = 0; y < 256; y++)
      for (let x = 0; x < 256; x++) {
        const gx = floor(x / size);
        const gy = floor(y / size);
        const fx = smooth(0, 1, x / size - gx);
        const fy = smooth(0, 1, y / size - gy);
        const v = (i: number, j: number) => hash(((gx + i) % n) + size * 7, (gy + j) % n);
        out[y * 256 + x] += weight * mix(mix(v(0, 0), v(1, 0), fx), mix(v(0, 1), v(1, 1), fx), fy);
      }
  }
  return out;
}

// The height of a line through some points, at x.
function heightAt(points: Point[], x: number) {
  for (let i = 1; i < points.length; i++)
    if (x <= points[i][0]) {
      const [ax, ay] = points[i - 1];
      const [bx, by] = points[i];
      return mix(ay, by, clamp((x - ax) / (bx - ax || 1)));
    }
  return points[points.length - 1][1];
}

const SKY = 0;
const PEAK = 1;
const HILL = 2;
const WOODS = 3;
const PINE = 4;
const WALL = 5;
const PANE = 6;
const ROOF = 7;
const INK = 8;

const RIDGE: Point[] = [
  [22, 134], [38, 122], [50, 111], [58, 104], [63, 97], [70, 86], [80, 79], [86, 72], [92, 66], [96, 62], [101, 67],
  [107, 74], [120, 88], [134, 102], [155, 115], [174, 130],
];
// Down the face: a height, then where the bare rock starts or ends there.
const CLIFF_LEFT: Point[] = [[73, 89], [88, 86], [94, 72], [102, 64], [116, 61], [141, 56]];
const CLIFF_RIGHT: Point[] = [[73, 105], [92, 108], [102, 112], [109, 121], [116, 131], [127, 145], [141, 152]];
const FAR_HILL: Point[] = [[170, 134], [189, 117], [207, 104], [221, 96], [233, 93], [254, 96], [276, 100]];
const WOODLAND: Point[] = [[0, 119], [14, 122], [36, 123], [50, 128], [95, 132], [150, 131], [200, 128], [276, 124]];
const PINES: [x: number, top: number, base: number][] = [
  [227, 103, 141], [239, 91, 141], [253, 100, 141], [265, 84, 141], [276, 97, 141], [219, 124, 141], [246, 118, 141],
  [3, 124, 141], [10, 129, 141], [18, 131, 141], [48, 130, 141], [54, 127, 141], [61, 123, 141], [71, 127, 141],
  [78, 131, 141], [84, 133, 141], [116, 132, 141], [122, 131, 141], [155, 131, 141], [161, 128, 141], [169, 116, 141],
  [174, 130, 141],
];

// The land: which part each cell belongs to, and how light it is there.
function drawLand() {
  const kind = new Uint8Array(W * (SHORE + 1));
  const shade = new Float32Array(W * (SHORE + 1));
  const set = (x: number, y: number, k: number, s: number) => {
    if (x < 0 || x >= W || y < 0 || y > SHORE) return;
    kind[y * W + x] = k;
    shade[y * W + x] = s;
  };
  for (let x = 0; x < W; x++) {
    const rough = (hash(floor(x / 2), 3) - 0.5) * 2.4;
    const ridge = heightAt(RIDGE, x) + rough * 0.8;
    const hill = heightAt(FAR_HILL, x) + rough * 0.6;
    const trees = heightAt(WOODLAND, x) - hash(x, 9) * 2.5 - (hash(floor(x / 3), 5) > 0.7 ? 3 : 0);
    for (let y = 0; y <= SHORE; y++) {
      if (x > 22 && x < 174 && y >= ridge) {
        // Bare rock between two broken edges, snow on either side.
        const jag = (hash(floor(y / 2), 21) - 0.5) * 4 + sin(y * 0.7) * 1.4;
        const teeth = 73 + hash(floor(x / 3), 8) * 9;
        const left = heightAt(CLIFF_LEFT, y) + jag;
        const right = heightAt(CLIFF_RIGHT, y) + jag;
        const bare = y > teeth && x > left && x < right;
        const gully = hash(floor((x + y * 0.8) / 3), floor(y / 7)) > 0.8;
        set(x, y, PEAK, bare ? 0 : x < 97 ? (gully ? 0.5 : 0.95) : gully ? 0.4 : 0.72);
      }
      if (x > 170 && y >= hill) set(x, y, HILL, 0.5 - (y - hill) * 0.006);
      if (y >= trees) set(x, y, WOODS, hash(floor(x / 2), floor(y / 2)) * 0.45 + (y - trees) * 0.012);
    }
  }
  for (const [px, top, base] of PINES)
    for (let y = top; y <= base; y++) {
      const down = y - top;
      const reach = 0.6 + down * 0.17 + ((down % 6) / 6) * (1.4 + down * 0.05);
      for (let x = floor(px - reach); x <= px + reach; x++)
        if (abs(x - px) < reach - hash(x, y) * 1.3 || x === px)
          set(x, y, PINE, clamp(down / 60) * 0.8 + hash(x * 3, y) * 0.35);
    }
  // The wood closes up to the right of the house.
  for (let x = 220; x < W; x++)
    for (let y = 122 + floor(hash(x, 2) * 5); y <= SHORE; y++) if (kind[y * W + x] !== PINE) set(x, y, PINE, 0.75);

  // The house: gable to the left, long roof to the right.
  for (let y = 116; y <= 138; y++)
    for (let x = 177; x <= 220; x++) {
      const slope = 116 + abs(x - 188) * 1.12;
      const gable = x >= 178 && x <= 198;
      if (gable && y >= slope && y < slope + 1.8) set(x, y, INK, 0);
      else if (x >= 178 && x <= 197 && y >= slope) set(x, y, WALL, 0);
      else if (x > 188 && y >= 117 && y <= 127) set(x, y, ROOF, y === 120 || y === 127 ? 0 : hash(x, floor(y / 3)) > 0.6 ? 0.9 : 0.55);
      else if (x > 197 && y > 127) set(x, y, WALL, 0.35);
    }
  const pane = (x0: number, y0: number, w: number, h: number) => {
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) if (x !== (w - 1) / 2 && y !== (h - 1) / 2) set(x0 + x, y0 + y, PANE, 0);
  };
  pane(185, 129, 5, 5);
  pane(200, 130, 5, 5);
  pane(213, 130, 5, 5);
  for (const [x, y] of [[187, 122], [186, 123], [187, 123], [188, 123], [187, 124]]) set(x, y, PANE, 0);
  for (let y = 130; y <= 138; y++) for (let x = 207; x <= 210; x++) set(x, y, ROOF, x === 209 && y === 134 ? 1.5 : 0.4);
  for (let y = 112; y <= 117; y++) for (let x = 208; x <= 212; x++) set(x, y, y === 112 ? INK : ROOF, 0.4);
  for (let x = 177; x <= 221; x++) for (let y = 138; y <= 139; y++) set(x, y, INK, 0);
  for (let x = 0; x < W; x++) set(x, SHORE, INK, 0);
  return { kind, shade };
}

const CLOUD_LOOP = 340;
const CLOUDS: [x: number, base: number, puffs: [x: number, r: number][]][] = [
  [22, 88, [[-22, 14], [-8, 22], [4, 25], [16, 16], [28, 9]]],
  [132, 83, [[-20, 8], [-9, 14], [2, 15], [14, 10], [24, 6]]],
  [222, 101, [[-60, 7], [-46, 12], [-32, 18], [-16, 15], [0, 17], [18, 25], [30, 20], [46, 16], [58, 9]]],
  [312, 92, [[-10, 6], [0, 10], [10, 7]]],
];

// Heaped clouds with flat undersides: 0 at the base, 1 at the top, below 0 where there is none.
function drawClouds() {
  const out = new Float32Array(CLOUD_LOOP * SHORE).fill(-1);
  for (const [cx, base, heaps] of CLOUDS) {
    // Smaller lumps round the top of each heap.
    const puffs = heaps.flatMap(([x, r], i): [number, number, number][] => [
      [x, 0, r],
      ...[0.5, 1, 1.5, 2.1, 2.6].map((a, k): [number, number, number] => [x + cos(a) * r * 0.86, -sin(a) * r * 0.86, r * (0.2 + hash(i + cx, k) * 0.2)]),
    ]);
    for (let y = 50; y < base; y++)
      for (let x = -80; x < 80; x++) {
        let deep = -1;
        for (const [px, py, r] of puffs) deep = max(deep, r - hypot(x - px, y - base - py) - hash(floor((cx + x) / 2), floor(y / 2)));
        if (deep > 0) out[y * CLOUD_LOOP + ((cx + x + CLOUD_LOOP) % CLOUD_LOOP)] = clamp((base - y) / 20 + 0.04);
      }
  }
  return out;
}

const CATTAILS: Point[] = [[8, 164], [22, 160], [34, 149], [37, 168], [58, 183], [252, 178], [270, 180]];
const BANK: Point[] = [[0, 184], [20, 192], [42, 198], [60, 204], [86, 209], [137, 212], [194, 209], [242, 201], [276, 190]];

// The near bank, with its grass and bulrushes.
function drawBank() {
  const out = new Uint8Array(W * LAND);
  for (let x = 0; x < W; x++) {
    const side = clamp(abs(x - 137) / 137);
    const blade = hash(x, 41) ** 2 * (4 + side * 15) + hash(floor(x / 3), 43) * 4;
    for (let y = max(0, floor(heightAt(BANK, x) - blade)); y < LAND; y++) out[y * W + x] = 1;
  }
  CATTAILS.forEach(([cx, top], i) => {
    const lean = i % 2 ? 0.12 : -0.1;
    for (let y = top; y < 205; y++) {
      const x = round(cx + (y - top) * lean);
      const head = y > top + 3 && y < top + 13;
      for (let k = head ? -1 : 0; k <= (head || y > top + 26 ? 1 : 0); k++) if (x + k >= 0 && x + k < W) out[y * W + x + k] = 1;
    }
  });
  return out;
}

const BOLT: Point[][] = [
  [[139, 25], [119, 48], [134, 53], [109, 80], [120, 82], [136, 112]],
  [[119, 48], [100, 62], [89, 76]],
  [[117, 86], [107, 100], [102, 114]],
];
const STARS = Array.from({ length: 110 }, (_, i) => ({
  x: floor(hash(i, 61) * W),
  y: floor(hash(i, 62) ** 1.3 * 112),
  show: hash(i, 63),
  big: i % 16 === 0,
}));

type Wave = { id: number; start: number; x: number; y: number; palette: number; done: number };

function createWeather(root: HTMLElement, stage: HTMLCanvasElement, card: HTMLCanvasElement, label: HTMLElement, day: Day, first: number) {
  const cardContext = card.getContext("2d")!;
  const stageContext = stage.getContext("2d")!;
  const image = cardContext.createImageData(W, H);
  const pixels = new Uint32Array(image.data.buffer);

  const glyphs = drawGlyphs();
  const noise = makeNoise();
  const { kind, shade } = drawLand();
  const clouds = drawClouds();
  const bank = drawBank();
  const level = new Uint8Array(W * H);
  const value = new Float32Array(W * (SHORE + 1));
  const soft = (x: number, y: number) => noise[((y & 255) << 8) | (x & 255)];

  // Canvas pixels are stored as ABGR.
  const pack = (r: number, g: number, b: number) => ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0;
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const inks = new Uint32Array(PALETTES.flatMap((p) => p.slice(0, 4).map((c) => pack(...(rgb(c) as [number, number, number])))));
  const papers = PALETTES.map((p) => pack(...(rgb(p[4]) as [number, number, number])));
  const shadows = PALETTES.map((p) => {
    const ink = rgb(p[1]);
    return pack(...(rgb(p[4]).map((v, i) => round(mix(v, ink[i], 0.17))) as [number, number, number]));
  });

  let target = first;
  let handle = FIRST_BAR + first * PITCH;
  let temp = day.hours[first].temp;
  let palette = day.hours[first].palette;
  const cardPalette = new Uint8Array(W * H).fill(palette);
  let stagePalette = new Uint8Array(0);
  let stageImage: ImageData | null = null;
  let stagePixels = new Uint32Array(0);
  let halo = new Uint8Array(0);
  let cols = 0;
  let rows = 0;
  let left = 0;
  let top = 0;
  let cell = 1;
  let waves: Wave[] = [];
  // The last wave to reach each cell, so an older one cannot paint over it.
  let count = 0;
  const cardWave = new Uint32Array(W * H);
  let stageWave = new Uint32Array(0);
  let stageDirty = true;
  let inverted = false;
  let strike = -9;
  let nextStrike = 0;
  let clock = 0;
  const icon = { sun: 0, drop: 0, moon: 0, cloud: 0, flake: 0 };
  icon[day.hours[first].icon] = 1;
  const drops = Array.from({ length: 150 }, (_, i) => ({ x: hash(i, 71) * 330, y: 45 + hash(i, 72) * 160, end: 150 + hash(i, 73) * 58, speed: 150 + hash(i, 74) * 70 }));
  let ripples: { x: number; y: number; age: number; size: number }[] = [];

  const calm = window.matchMedia("(prefers-reduced-motion: reduce)");

  function set(x: number, y: number, l: number) {
    if (x >= 0 && x < W && y >= 0 && y < H) level[y * W + x] = l;
  }
  function line([ax, ay]: Point, [bx, by]: Point, l: number, thick = 1) {
    const steps = ceil(max(abs(bx - ax), abs(by - ay)));
    for (let i = 0; i <= steps; i++)
      for (let k = 0; k < thick; k++) set(round(mix(ax, bx, i / steps)) + k, round(mix(ay, by, i / steps)), l);
  }

  function paintScene(look: Look, hour: number, t: number, bright: number) {
    const sun = along(SUN_PATH, hour - 5);
    const moon = along(MOON_PATH, hour < 7 ? hour + 4 : hour - 20);
    const sunSize = sun ? mix(16, 20, smooth(55, 95, sun[1])) : 0;
    const drift = t * 0.9;
    const storm = look.storm;

    for (let y = 0; y <= SHORE; y++) {
      const fall = smooth(34, 112, y);
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        const k = kind[i];
        const s = shade[i];
        let v = 0;
        if (k === SKY) {
          v = mix(look.top, look.low, fall);
          let disc = false;
          if (sun) {
            const d = hypot(x - sun[0], y - sun[1]) - sunSize;
            if (d < 0) disc = look.veil < 0.5;
            else v += clamp(1 - d / 52) ** 2 * (2.15 - v) * (1 - storm * 0.8) * (1 - look.veil);
          }
          if (moon) {
            const mx = x - moon[0];
            const my = y - moon[1];
            const d = hypot(mx, my) - 15;
            if (d < 0 && look.veil < 0.5) {
              disc = true;
              const sea = hypot(mx + 4, my + 4) < 5 || hypot(mx - 5, my - 3) < 3.6 || hypot(mx + 3, my - 7) < 2.2 || hypot(mx - 2, my + 7) < 3;
              v = sea ? 2 : 3;
            } else if (d >= 0) v += clamp(1 - d / 46) ** 2 * (1.7 - v) * look.stars;
          }
          if (disc && v < 2) v = 3;
          else if (disc && !moon) v = 3;
          if (look.stars > 0.3 && !disc) v += (soft(x + y, y * 2) - 0.5) * 0.9 * (1 - fall);
          if (look.puff > 0 && !disc) {
            const heap = clouds[y * CLOUD_LOOP + (floor(x + drift) % CLOUD_LOOP)];
            if (heap >= 0) {
              const lump = (soft(x * 3 + floor(drift) * 3, y * 4) - 0.5) * (3.2 - look.hi) * 1.6;
              v = mix(v, mix(min(2, look.hi), look.hi, smooth(0.05, 0.45, heap)) + lump, look.puff);
            }
          }
          if (storm > 0) {
            const edge = 88 + (soft(x + floor(drift * 2), 40) - 0.5) * 34;
            const cover = clamp((edge * (0.35 + storm * 0.65) - y) / 14 + 0.3) * smooth(0, 0.6, storm);
            const roll = soft(floor(x * 0.8 + drift * 3), floor(y * 2.6)) * 0.65 + soft(floor(x * 2 - drift * 2), y * 5 + 90) * 0.35;
            const heavy = clamp((roll - 0.24) * 2.4, 0, 1.7) + (y / 90) * 0.35 - 0.2 * storm;
            v = mix(v, heavy, clamp(cover));
          }
          v += bright * 0.75;
        } else if (k === PEAK) {
          const haze = smooth(80, 126, y) * (look.stars > 0.5 ? 0.7 : 1.25);
          v = look.rock + s * (look.snow - look.rock) + haze * (1 - s) * (0.72 - look.mist * 0.35) * (1 - look.lit * 0.55) + bright * 0.7;
          v = mix(v, 1.9, look.mist * smooth(108, 128, y) * 0.6);
        } else if (k === HILL) v = min(look.rock + s * look.land * 1.6 + bright * 0.6, 2);
        else if (k === WOODS) v = clamp(0.35 + look.land + s * (0.4 + look.land * 0.8) - look.stars * 0.25, 0, 1.7) + look.mist * 0.2 + bright * 0.4;
        else if (k === PINE) v = s * look.land * 1.35 + look.mist * (x < 180 ? 0.4 : 0) + bright * 0.35;
        else if (k === WALL) v = mix(3 - s - storm * 0.25 * (1 - s), 1, smooth(0.4, 0.9, look.lit));
        else if (k === PANE) v = smooth(0.4, 0.9, look.lit) * 3;
        else if (k === ROOF) v = s * mix(1, 0.55, look.lit);
        value[i] = v;
      }
    }

    // Smoke from the chimney once the fire is lit.
    if (look.lit > 0.5)
      for (let y = 84; y < 112; y++) {
        const up = 111 - y;
        const mid = 210 + up * 0.42 + sin(up * 0.3 - t * 1.6) * (0.5 + up * 0.07);
        const half = 1 + up * 0.13;
        for (let x = floor(mid - half); x <= mid + half; x++) {
          const i = y * W + x;
          if (kind[i] !== PINE && soft(x * 6, floor(y * 6 + t * 40)) > 0.42) value[i] = max(value[i], mix(1.9, 1.2, up / 28));
        }
      }

    for (let y = 0; y <= SHORE; y++)
      for (let x = 0; x < W; x++) {
        const i = y * W + x;
        level[i] = clamp(floor(value[i] + threshold(x, y)), 0, 3);
      }

    if (look.stars > 0.05)
      STARS.forEach((star, i) => {
        if (star.show > look.stars || kind[star.y * W + star.x] !== SKY || value[star.y * W + star.x] > 1.6) return;
        const twinkle = sin(t * (1 + star.show * 2) + i * 5);
        if (twinkle < -0.75) return;
        set(star.x, star.y, twinkle > 0 ? 3 : 2);
        if (star.big && twinkle > 0) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) set(star.x + dx, star.y + dy, twinkle > 0.6 ? 3 : 2);
      });

    // The lake mirrors what stands above it, broken up by the ripples.
    const light = sun && hour < 20.6 ? sun : moon;
    const shine = light ? (1 - smooth(0.4, 0.8, storm)) * smooth(145, 122, light[1]) * (1 - look.veil) : 0;
    for (let y = SHORE + 1; y < LAND; y++) {
      const down = y - SHORE;
      const from = SHORE - floor(down * 1.3);
      const shake = sin(y * 1.7 + t * 2.2) * min(3, down * 0.09) + sin(y * 0.6 - t * 1.3) * min(2.5, down * 0.05);
      for (let x = 0; x < W; x++) {
        const sx = clamp(round(x + shake), 0, W - 1);
        const above = from * W + sx;
        let v = value[above];
        if (kind[above] === SKY) v = min(v, 2.1);
        const streak = soft(floor(x * 0.32 + sin(y) * 9 + t * 1.5), y * 7) - 0.5;
        const band = soft(floor(x * 0.45 - t * 2), floor(y * 3.2) + 120) - 0.5;
        v += (streak * 1.1 + band * 1.7) * smooth(2, 22, down);
        v -= smooth(178, 214, y) * 0.55;
        if (storm > 0.5) v = mix(v, 1 + band * 1.6 + bright * 0.7, (storm - 0.5) * 1.1);
        if (shine > 0.2 && light) {
          const row = floor(y / 2);
          const half = (3 + down * 0.4) * (0.55 + soft(row * 23, floor(t * 5)) * 0.95);
          const off = x - light[0] + sin(y * 1.1 + t * 1.8) * 2;
          const dash = soft(floor(x * 1.1 + sin(row * 2.3) * 14 + t * 3 + (y & 1)), row * 19);
          if (abs(off) < half && dash > 0.34 + (abs(off) / half) * 0.12 && (floor(y + sin(x * 0.42 + y * 0.9 + t * 2) * 1.1) & 3) > 0) v = 1 + 2 * smooth(0.2, 0.6, shine);
        }
        level[y * W + x] = clamp(floor(v + threshold(x, y)), 0, 3);
      }
    }
    for (let x = 149; x < 182; x++) set(x, 143, 0);
    for (let x = 150; x < 178; x += 7) for (let y = 143; y < 148; y++) set(x, y, 0);

    // The rowing boat.
    const bob = round(sin(t * 1.1) * 0.8);
    const hull = look.stars > 0.8 ? 0 : storm > 0.7 ? 2 : 3;
    for (let x = 0; x < 26; x++) {
      const end = min(x, 25 - x);
      if (end < 2) set(103 + x, 158 + bob, hull);
      if (end > 0) set(103 + x, 159 + bob + (end > 2 ? 1 : 0), hull);
      if (end > 2) set(103 + x, 161 + bob, 0);
      if (end > 4) set(103 + x, 162 + bob, 0);
    }

    // Birds, wings up and wings out.
    for (let i = 0; i < 5; i++) {
      if (hash(i, 81) * 0.8 + 0.1 > look.birds) continue;
      const x = floor(((i * 17 + 72 + t * (3 + hash(i, 82))) % (W + 40)) - 20);
      const y = floor(66 + hash(i, 83) * 16 + sin(t * 0.7 + i) * 2);
      const flap = sin(t * 7 + i * 2) > 0 ? 1 : -1;
      for (let k = -4; k <= 4; k++) set(x + k, y - (abs(k) > 2 ? 2 : abs(k) > 0 ? 1 : 0) * flap, 0);
    }

    if (bright > 0 || inverted)
      BOLT.forEach((path, i) => {
        for (let p = 1; p < path.length; p++) line(path[p - 1], path[p], 3, i ? 1 : p < 3 ? 3 : 2);
      });
  }

  function paintRain(amount: number, dt: number) {
    drops.forEach((drop, i) => {
      if (i / drops.length > amount) return;
      drop.y += drop.speed * dt;
      drop.x -= drop.speed * dt * 0.34;
      if (drop.y > drop.end) {
        if (ripples.length < 34) ripples.push({ x: drop.x, y: drop.end, age: 0, size: 4 + Math.random() * 11 });
        drop.y = 42 + Math.random() * 14;
        drop.x = Math.random() * 330;
        drop.end = 150 + Math.random() * 58;
      }
      const long = 5 + (i % 7);
      for (let k = 0; k < long; k++) set(round(drop.x + k * 0.34), round(drop.y - k), i % 4 ? 3 : 2);
    });
    ripples = ripples.filter((r) => (r.age += dt * 1.3) < 1);
    for (const r of ripples) {
      const rx = 1 + r.size * r.age;
      const steps = ceil(rx * 7);
      for (let i = 0; i < steps; i++) {
        const a = (i / steps) * PI * 2;
        set(round(r.x + cos(a) * rx), round(r.y + sin(a) * rx * 0.36), r.age < 0.65 ? 3 : 2);
      }
      if (r.age < 0.2) for (const [dx, dy] of [[0, -2], [-2, -1], [2, -1], [0, -3]]) set(round(r.x) + dx, round(r.y) + dy, 3);
    }
  }

  function paintSnow(amount: number, t: number, dt: number) {
    drops.forEach((drop, i) => {
      if (i / drops.length > amount) return;
      drop.y += drop.speed * dt * 0.14;
      if (drop.y > drop.end) {
        drop.y = 42 + Math.random() * 14;
        drop.x = Math.random() * W;
      }
      const x = round(drop.x + sin(t * 0.9 + i) * 4) % W;
      set(x, round(drop.y), 3);
      if (i % 3 === 0) for (const [dx, dy] of [[1, 0], [0, 1], [1, 1]]) set(x + dx, round(drop.y) + dy, 3);
    });
  }

  function paintBank(t: number) {
    for (let y = 145; y < LAND; y++)
      for (let x = 0; x < W; x++) {
        const sway = round(sin(t * 1.4 + x * 0.05) * clamp((206 - y) / 34) * 1.6);
        if (bank[y * W + clamp(x + sway, 0, W - 1)]) level[y * W + x] = 0;
      }
    level.fill(0, LAND * W);
  }

  // Two digits that roll like an odometer, then the degree ring.
  function paintTemperature() {
    const size = abs(temp);
    const whole = floor(size + 1e-4);
    const part = max(0, size - whole);
    const tens = floor(whole / 10);
    const roll = whole % 10 === 9 ? part : 0;
    const reel = (x0: number, a: number, b: number, shift: number, l: number, offset: number) => {
      for (const [digit, y0] of [[a, 16 - shift * 72], [b, 88 - shift * 72]]) {
        if (digit < 0) continue;
        const start = round(y0) + offset;
        for (let y = max(8, start); y < min(88, start + 62); y++) {
          const fade = min((y - 8) / 7, (88 - y) / 7);
          for (let x = 0; x < 32; x++)
            if (glyphs[digit][(y - start) * 32 + x] && fade > threshold(x, y)) set(x0 + x + offset, y, l);
        }
      }
    };
    for (const [l, offset] of [[0, 2], [3, 0]]) {
      reel(158, tens || -1, (tens + (roll ? 1 : 0)) || -1, roll, l, offset);
      reel(198, whole % 10, (whole + 1) % 10, part, l, offset);
      if (temp < -0.5) {
        const x0 = (size > 9.5 ? 158 : 198) - 27;
        for (let y = 0; y < 8; y++) for (let x = 0; x < 20; x++) if (toSegment(x + 0.5, y + 0.5, [4, 4], [16, 4]) < 4.15) set(x0 + x + offset, 43 + y + offset, l);
      }
      for (let y = 0; y < 22; y++)
        for (let x = 0; x < 22; x++) {
          const d = hypot(x - 10.5, y - 10.5);
          if (d < 11.2 && d > 4.8) set(236 + x + offset, 16 + y + offset, l);
        }
    }
  }

  function paintChart() {
    const temps = day.hours.map((h) => h.temp);
    const coldest = min(...temps);
    const range = max(6, max(...temps) - coldest);
    day.hours.forEach(({ temp: degrees, icon: kindOfHour }, i) => {
      const x0 = 20 + i * PITCH;
      const near = smooth(6, 19, abs(x0 + 3 - handle));
      const tall = max(1, round((day.known ? 4.5 + ((degrees - coldest) / range) * 23.1 : 0) * near));
      const ink = x0 + 3 < handle ? 2 : 1;
      for (let y = 266 - tall; y < 266; y++)
        for (let x = x0; x < x0 + 6; x++) if ((kindOfHour !== "drop" && kindOfHour !== "flake") || (x + y) & 1) set(x, y, ink);
    });
    const cx = handle;
    for (let y = -18; y <= 12; y++)
      for (let x = -13; x <= 13; x++) {
        const px = round(cx) + x;
        const dx = px + 0.5 - cx;
        const sunny = hypot(dx, y) - 10.4;
        const tip = clamp((y + 17) / 17);
        const drop = y < 0 ? abs(dx) - 10.4 * tip ** 0.8 : sunny;
        const moony = max(hypot(dx, y) - 10.4, 9.2 - hypot(dx - 5.5, y + 4));
        const cloudy = min(hypot(dx + 6, y - 2) - 5.5, hypot(dx - 0.5, y + 2) - 7.5, hypot(dx - 7, y - 2.5) - 5);
        const arms = min(abs(dx), abs(dx * 0.5 + y * 0.866), abs(dx * 0.5 - y * 0.866)) - 1.3;
        const flaky = max(sunny, min(arms, hypot(dx, y) - 3.5));
        if (sunny * icon.sun + drop * icon.drop + moony * icon.moon + cloudy * icon.cloud + flaky * icon.flake < 0) set(px, 248 + y, 3);
      }
  }

  function spreadWaves(now: number) {
    if (!waves.length) return;
    const far = hypot(cols, rows) + 100;
    for (const wave of waves) {
      const reach = calm.matches ? 1e5 : (now - wave.start) * 1000;
      // Only the ring that is changing: everything inside `done` already has.
      const spread = (into: Uint8Array, by: Uint32Array, w: number, h: number, ox: number, oy: number) => {
        for (let y = 0; y < h; y++) {
          const dy = y - oy;
          const outer = reach * reach - dy * dy;
          if (outer <= 0) continue;
          const half = Math.sqrt(outer);
          const hole = wave.done > abs(dy) ? Math.sqrt(wave.done * wave.done - dy * dy) : -1;
          const end = min(w - 1, floor(ox + half));
          for (let x = max(0, ceil(ox - half)); x <= end; x++) {
            const dx = x - ox;
            if (abs(dx) < hole) {
              x = floor(ox + hole);
              continue;
            }
            const i = y * w + x;
            const r = reach - threshold(x, y) * 90;
            if (r > 0 && by[i] < wave.id && dx * dx + dy * dy < r * r) {
              into[i] = wave.palette;
              by[i] = wave.id;
            }
          }
        }
      };
      spread(cardPalette, cardWave, W, H, wave.x, wave.y);
      spread(stagePalette, stageWave, cols, rows, wave.x + left, wave.y + top);
      wave.done = reach - 90;
      if (reach > far) wave.start = -1;
    }
    waves = waves.filter((wave) => wave.start >= 0);
    stageDirty = true;
  }

  function show() {
    const flip = inverted ? 3 : 0;
    for (let i = 0; i < pixels.length; i++) pixels[i] = inks[cardPalette[i] * 4 + (level[i] ^ flip)];
    cardContext.putImageData(image, 0, 0);
    if (!stageDirty || !stageImage) return;
    stageDirty = false;
    for (let i = 0; i < stagePixels.length; i++) {
      const p = stagePalette[i];
      stagePixels[i] = inverted ? inks[p * 4 + halo[i]] : halo[i] ? shadows[p] : papers[p];
    }
    stageContext.putImageData(stageImage, 0, 0);
  }

  function colourText() {
    const colours = PALETTES[palette];
    root.style.setProperty("--pw-ink", colours[inverted ? 3 : 0]);
    root.style.setProperty("--pw-text", colours[inverted ? 0 : 3]);
    root.style.setProperty("--pw-soft", colours[inverted ? 1 : 2]);
  }

  function frame(dt: number) {
    const still = calm.matches;
    clock += still ? 0 : dt;
    const ease = (rate: number) => (still ? 1 : 1 - exp(-dt * rate));
    const goal = FIRST_BAR + target * PITCH;
    handle += (goal - handle) * ease(11);
    if (abs(goal - handle) < 0.05) handle = goal;
    const hour = (handle - FIRST_BAR) / PITCH;
    const here = day.hours[clamp(round(hour), 0, DAY - 1)];
    temp += (here.temp - temp) * ease(9);
    if (abs(here.temp - temp) < 0.008) temp = here.temp;
    for (const key of ICONS) icon[key] += ((here.icon === key ? 1 : 0) - icon[key]) * ease(14);
    if (here.palette !== palette) {
      palette = here.palette;
      waves.push({ id: ++count, start: clock, x: handle, y: 248, palette, done: 0 });
      colourText();
    }

    const from = day.looks[floor(hour)];
    const to = day.looks[min(ceil(hour), DAY - 1)];
    const look = Object.fromEntries(LOOK.map((key) => [key, mix(from[key], to[key], hour % 1)])) as Look;
    // A strike: the whole card turns to its negative twice, with a bright sky after each.
    if (!still && look.thunder > 0.8) {
      if (!nextStrike) nextStrike = clock + 0.9;
      if (clock > nextStrike) {
        strike = clock;
        nextStrike = clock + 4.5 + Math.random() * 5;
      }
    } else nextStrike = 0;
    const since = clock - strike;
    const negative = look.thunder > 0.5 && (since < 0.09 || (since > 0.16 && since < 0.27));
    const bright = look.thunder > 0.5 && since < 0.6 ? 1 - smooth(0.35, 0.6, since) : 0;
    if (negative !== inverted) {
      inverted = negative;
      stageDirty = true;
      colourText();
    }

    paintScene(look, day.solar(hour), clock, bright);
    if (look.rain > 0.02) paintRain(look.rain, still ? 0 : dt);
    else ripples = [];
    if (look.flakes > 0.02) paintSnow(look.flakes, clock, still ? 0 : dt);
    paintBank(clock);
    if (day.known) paintTemperature();
    paintChart();
    spreadWaves(clock);
    show();
    label.style.left = `calc(var(--cell) * ${clamp(handle, 30, W - 32)})`;
  }

  let raf = 0;
  let last = 0;
  let visible = false;
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    frame(min((now - last) / 1000, 0.05));
    last = now;
  }
  function play() {
    cancelAnimationFrame(raf);
    if (!cols) return;
    if (visible && !calm.matches) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    } else frame(0);
  }

  function size() {
    const { clientWidth: w, clientHeight: h } = root;
    if (!w || !h) return;
    // Whole screen pixels to a cell, so every square is the same size.
    const dpr = window.devicePixelRatio || 1;
    cell = max(1, floor(min(w / (W + 24), h / (H + 28)) * dpr)) / dpr;
    cols = ceil(w / cell);
    rows = ceil(h / cell);
    left = floor((w / cell - W) / 2);
    top = floor((h / cell - H) / 2);
    root.style.setProperty("--cell", `${cell}px`);
    root.style.setProperty("--pw-x", `${left * cell}px`);
    root.style.setProperty("--pw-y", `${top * cell}px`);
    stage.width = cols;
    stage.height = rows;
    stage.style.width = `${cols * cell}px`;
    stage.style.height = `${rows * cell}px`;
    stageImage = stageContext.createImageData(cols, rows);
    stagePixels = new Uint32Array(stageImage.data.buffer);
    waves = [];
    cardPalette.fill(palette);
    stagePalette = new Uint8Array(cols * rows).fill(palette);
    stageWave = new Uint32Array(cols * rows);
    // The card's shadow, thinning out in dots.
    halo = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++) {
        const dx = max(left + 12 - x, x - (left + W - 13), 0);
        const dy = max(top + 18 - y, y - (top + H - 7), 0);
        if (0.8 - hypot(dx, dy) / 32 > threshold(x, y)) halo[y * cols + x] = 1;
      }
    stageDirty = true;
    play();
  }

  colourText();
  const resized = new ResizeObserver(size);
  resized.observe(root);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(root);
  calm.addEventListener("change", play);

  return {
    go(to: Day, hour: number) {
      day = to;
      target = hour;
      if (calm.matches && cols) frame(0);
    },
    stop() {
      cancelAnimationFrame(raf);
      resized.disconnect();
      seen.disconnect();
      calm.removeEventListener("change", play);
    },
  };
}

export function PixelWeather({
  location,
  place,
  hour,
  className = "",
}: {
  location?: string;
  place?: string;
  hour?: number;
  className?: string;
}) {
  const query = location?.trim() ?? "";
  const [loaded, setLoaded] = useState<{ query: string; report: Report | null; day: Day } | null>(null);
  const live = loaded?.query === query ? loaded : null;
  const day = query ? (live?.day ?? LOADING) : SAMPLE;
  const title = place ?? (query ? (live?.report?.place ?? query) : "Glen Orrin");
  const home = clamp(round(hour ?? (query ? (live?.report?.hour ?? 12) : 7)), 0, DAY - 1);
  // The hour the handle was left on. Another location starts from its own time again.
  const [picked, setPicked] = useState<{ query: string; hour: number } | null>(null);
  const shown = picked?.query === query ? picked.hour : home;
  const now = day.hours[shown];

  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLCanvasElement>(null);
  const label = useRef<HTMLSpanElement>(null);
  const weather = useRef<ReturnType<typeof createWeather> | null>(null);
  const start = useRef({ day, shown });

  useEffect(() => {
    const made = createWeather(root.current!, stage.current!, card.current!, label.current!, start.current.day, start.current.shown);
    weather.current = made;
    return () => made.stop();
  }, []);
  useEffect(() => {
    weather.current?.go(day, shown);
  }, [day, shown]);
  useEffect(() => {
    if (!query) return;
    const ending = new AbortController();
    const load = async () => {
      try {
        const report = await readWeather(query, ending.signal);
        setLoaded({ query, report, day: report?.day ?? blankDay("Place not found") });
      } catch {
        if (ending.signal.aborted) return;
        // A failed refresh keeps the weather that is already there.
        setLoaded((old) => (old?.query === query && old.report ? old : { query, report: null, day: blankDay("Weather unavailable") }));
      }
    };
    // Waits for a pause, in case the place is being typed; then keeps up with the day.
    const soon = setTimeout(load, 400);
    const often = setInterval(load, 15 * 60 * 1000);
    return () => {
      clearTimeout(soon);
      clearInterval(often);
      ending.abort();
    };
  }, [query]);

  function scrub(event: PointerEvent<HTMLDivElement>) {
    if (!day.known) return;
    const box = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width) * W;
    setPicked({ query, hour: clamp(round((x - FIRST_BAR) / PITCH), 0, DAY - 1) });
  }
  function step(event: KeyboardEvent) {
    const to = {
      ArrowLeft: shown - 1,
      ArrowDown: shown - 1,
      ArrowRight: shown + 1,
      ArrowUp: shown + 1,
      PageDown: shown - 6,
      PageUp: shown + 6,
      Home: 0,
      End: DAY - 1,
    }[event.key];
    if (to === undefined || !day.known) return;
    event.preventDefault();
    setPicked({ query, hour: clamp(to, 0, DAY - 1) });
  }

  const [first] = useState(() => PALETTES[now.palette]);
  const cells = (n: number) => `calc(var(--cell) * ${n})`;

  return (
    <div
      ref={root}
      className={`relative h-full min-h-72 w-full overflow-hidden ${className}`}
      // Only the first paint: the effect takes these over.
      style={{ "--cell": "2px", "--pw-ink": first[0], "--pw-text": first[3], "--pw-soft": first[2] } as CSSProperties}
    >
      <canvas ref={stage} aria-hidden className="absolute left-0 top-0 max-w-none [image-rendering:pixelated]" />
      <div
        className="absolute select-none overflow-hidden"
        style={{
          left: "var(--pw-x, 0px)",
          top: "var(--pw-y, 0px)",
          width: cells(W),
          height: cells(H),
          borderRadius: cells(17),
          background: "var(--pw-ink)",
          color: "var(--pw-text)",
        }}
      >
        <canvas ref={card} width={W} height={H} aria-hidden className="absolute inset-0 size-full [image-rendering:pixelated]" />
        <p className="absolute truncate leading-[1.3]" style={{ left: cells(19.5), top: cells(13.5), maxWidth: cells(134), fontSize: cells(13.6) }}>
          {title}
        </p>
        <p className="absolute leading-none" style={{ left: cells(19.5), top: cells(33.5), fontSize: cells(9.4) }}>
          {now.sky}
          {day.known && <span className="sr-only">, {now.temp} degrees</span>}
        </p>
        <span
          ref={label}
          aria-hidden
          className="absolute -translate-x-1/2 whitespace-nowrap leading-none"
          style={{ left: cells(FIRST_BAR + home * PITCH), top: cells(221), fontSize: cells(9.4) }}
        >
          {hourName(shown)}
        </span>
        {[0, 6, 12, 18].map((h) => (
          <span
            key={h}
            aria-hidden
            className={`absolute whitespace-nowrap leading-none ${h ? "-translate-x-1/2" : ""}`}
            style={{ left: cells(h ? FIRST_BAR + h * PITCH : 19.5), top: cells(270), fontSize: cells(7.4), color: "var(--pw-soft)" }}
          >
            {hourName(h)}
          </span>
        ))}
        <div
          role="slider"
          tabIndex={0}
          aria-label={`Hour of the day in ${title}`}
          aria-disabled={!day.known}
          aria-valuemin={0}
          aria-valuemax={DAY - 1}
          aria-valuenow={shown}
          aria-valuetext={day.known ? `${hourName(shown)}, ${now.temp} degrees, ${now.sky}` : now.sky}
          onKeyDown={step}
          onPointerDown={(event) => {
            if (event.button) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            scrub(event);
          }}
          // Only while it is held: passing over does nothing.
          onPointerMove={(event) => event.currentTarget.hasPointerCapture(event.pointerId) && scrub(event)}
          className="absolute inset-x-0 bottom-0 cursor-grab touch-pan-y active:cursor-grabbing outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-(--pw-text)"
          style={{ top: cells(CHART), borderRadius: cells(17) }}
        />
      </div>
    </div>
  );
}
