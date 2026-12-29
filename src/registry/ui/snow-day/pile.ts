import type { SnowConfig } from "./config";
import { clamp } from "./math";
import type { Rect } from "./types";

/** Mound silhouette in px, sampled every 1/36 of the card. */
const MOUND = [
  46, 46, 46, 46, 46, 47, 48, 47, 47, 48, 50, 52, 54, 56, 58, 60, 59, 57, 54, 54, 55, 54, 55, 58, 62,
  65, 67, 68, 69, 68, 67, 63, 58, 56, 54, 52, 50,
];
const CORNER = 14;
/** Width over which mounds, and the thin layer, round off at the ends. */
const MOUND_END = 34;
const DRIFT_END = 14;

export interface Support {
  y: number;
  /** Horizontal part of the contact normal: 0 on level snow, ±1 on a wall. */
  nx: number;
}

/** Snow resting on a level edge: a heightfield, one depth per column. */
export class Pile {
  rect: Rect = { left: 0, top: 0, width: 0, height: 0 };
  depth = new Float32Array(0);
  private cap = new Float32Array(0);
  private drift = new Float32Array(0);
  /** Seconds each column still stays bare after a sweep. */
  private bare = new Float32Array(0);
  private config: SnowConfig;

  /** The floor runs from one side of the screen to the other, so it has no rounded ends. */
  private floor: boolean;

  constructor(config: SnowConfig, floor = false) {
    this.config = config;
    this.floor = floor;
  }

  get start() {
    return this.rect.left - this.config.pile.overhang;
  }

  get end() {
    return this.rect.left + this.rect.width + this.config.pile.overhang;
  }

  setRect(rect: Rect) {
    const old = this.depth;
    const resized = rect.width !== this.rect.width;
    this.rect = rect;
    if (!resized) return;
    const { step, overhang, driftDepth, floorScale } = this.config.pile;
    const n = Math.max(2, Math.round((rect.width + overhang * 2) / step) + 1);
    this.depth = new Float32Array(n);
    this.cap = new Float32Array(n);
    this.drift = new Float32Array(n);
    this.bare = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const u = i / (n - 1);
      if (old.length > 1) this.depth[i] = sample(old, u);
      const inset = this.floor ? Infinity : Math.min(i, n - 1 - i) * step;
      this.cap[i] = sample(MOUND, u) * roundOff(inset / MOUND_END) * 1.03 * (this.floor ? floorScale : 1);
      this.drift[i] =
        driftDepth *
        roundOff(inset / DRIFT_END) * (1 + 0.16 * Math.sin(u * 13 + 1) + 0.12 * Math.sin(u * 29) + 0.05 * Math.sin(u * 61));
    }
  }

  xAt(i: number) {
    return this.start + i * this.config.pile.step;
  }

  private index(x: number) {
    return (x - this.start) / this.config.pile.step;
  }

  covers(x: number) {
    return x >= this.start && x <= this.end;
  }

  /** The edge itself, following the card's rounded corners. */
  baseY(x: number) {
    const { left, width, top } = this.rect;
    if (this.floor) return top;
    const inset = Math.min(x - left, left + width - x);
    if (inset >= CORNER) return top;
    const d = CORNER - Math.max(0, inset);
    return top + CORNER - Math.sqrt(CORNER * CORNER - d * d);
  }

  depthAt(x: number) {
    if (!this.covers(x)) return 0;
    const f = clamp(this.index(x), 0, this.depth.length - 1);
    const i = Math.floor(f);
    const next = this.depth[Math.min(i + 1, this.depth.length - 1)];
    return this.depth[i] + (next - this.depth[i]) * (f - i);
  }

  /** Falling snow stops adding up once a mound has reached its size. */
  isFull(x: number) {
    const i = clamp(Math.round(this.index(x)), 0, this.depth.length - 1);
    return this.bare[i] > 0 || this.depth[i] >= this.cap[i] * this.config.pile.moundScale;
  }

  surfaceY(x: number) {
    return this.baseY(x) - this.depthAt(x);
  }

  /** Total snow on the card, px². */
  mass() {
    let sum = 0;
    for (const d of this.depth) sum += d;
    return sum * this.config.pile.step;
  }

  /** Clear the snow around x completely, with soft edges. */
  wipe(x: number, halfWidth: number) {
    const from = Math.max(0, Math.ceil(this.index(x - halfWidth)));
    const to = Math.min(this.depth.length - 1, Math.floor(this.index(x + halfWidth)));
    for (let i = from; i <= to; i++) {
      const edge = Math.abs(this.xAt(i) - x) / halfWidth;
      this.depth[i] *= edge < 0.6 ? 0 : (edge - 0.6) / 0.4;
    }
  }

  /** Lay snow around x under a cosine bell. On the card all of it lands, even next to an end. */
  add(x: number, mass: number, halfWidth: number) {
    const { step } = this.config.pile;
    const w = Math.max(halfWidth, step * 1.5);
    const from = Math.max(0, Math.ceil(this.index(x - w)));
    const to = Math.min(this.depth.length - 1, Math.floor(this.index(x + w)));
    let total = 0;
    for (let i = from; i <= to; i++) total += 1 + Math.cos((Math.PI * (this.xAt(i) - x)) / w);
    // Snow that lands past the side of the screen is gone, not heaped up at the edge.
    if (this.floor && (x - w < this.start || x + w > this.end)) total = Math.max(total, (2 * w) / step);
    if (total <= 0) return;
    for (let i = from; i <= to; i++) {
      this.depth[i] += ((1 + Math.cos((Math.PI * (this.xAt(i) - x)) / w)) / total) * (mass / step);
    }
  }

  /** Remove about `amount` within halfWidth of x, and thin snow there whole. Returns what came off. */
  take(x: number, halfWidth: number, amount: number) {
    const { step, thin, bare } = this.config.pile;
    const from = Math.max(0, Math.ceil(this.index(x - halfWidth)));
    const to = Math.min(this.depth.length - 1, Math.floor(this.index(x + halfWidth)));
    let available = 0;
    for (let i = from; i <= to; i++) available += this.depth[i] * step;
    if (available <= 0) return 0;
    const share = Math.min(1, amount / available);
    let taken = 0;
    for (let i = from; i <= to; i++) {
      const off = this.depth[i] <= thin ? this.depth[i] : this.depth[i] * share;
      this.depth[i] -= off;
      taken += off * step;
      if (this.depth[i] === 0) this.bare[i] = bare;
    }
    return taken;
  }

  /** Steady fine snowfall: a thin layer first, then drifts that swell into mounds. */
  grow(dt: number, layerSeconds: number) {
    const { moundFill, moundScale } = this.config.pile;
    for (let i = 0; i < this.depth.length; i++) {
      if (this.bare[i] > 0) {
        this.bare[i] -= dt;
        continue;
      }
      const thin = this.drift[i];
      const cap = Math.max(thin, this.cap[i] * moundScale);
      if (this.depth[i] >= cap) continue;
      const rate = this.depth[i] < thin ? thin / layerSeconds : (cap - thin) / moundFill;
      this.depth[i] = Math.min(cap, this.depth[i] + rate * dt);
    }
  }

  /** Let slopes steeper than the snow can hold slide downhill. Mass is conserved. */
  relax(dt: number) {
    const { step, maxSlope, relaxRate, crestRadius } = this.config.pile;
    const share = Math.min(0.25, relaxRate * dt);
    const n = this.depth.length;
    const ends = this.floor ? 1 : MOUND_END / step;
    const bend = (step * step) / crestRadius;
    for (let pass = 0; pass < 3; pass++) {
      for (let i = 0; i < n - 1; i++) {
        // The packed ends of a pile hold a near-vertical face.
        const limit = (!this.floor && (i < ends || i > n - 2 - ends) ? 8 : maxSlope) * step;
        const diff = this.depth[i] - this.depth[i + 1];
        const excess = Math.abs(diff) - limit;
        if (excess <= 0) continue;
        const move = excess * share * Math.sign(diff);
        this.depth[i] -= move;
        this.depth[i + 1] += move;
      }
      for (let i = Math.ceil(ends); i < n - ends; i++) {
        const sharp = 2 * this.depth[i] - this.depth[i - 1] - this.depth[i + 1] - bend;
        if (sharp <= 0) continue;
        const move = Math.min(sharp * share, this.depth[i] / 2);
        this.depth[i] -= move;
        this.depth[i - 1] += move / 2;
        this.depth[i + 1] += move / 2;
      }
    }
  }

  /** Highest centre a ball of radius r can rest at over x, or null when nothing is below it. */
  support(x: number, r: number): Support | null {
    const from = Math.max(0, Math.ceil(this.index(x - r)));
    const to = Math.min(this.depth.length - 1, Math.floor(this.index(x + r)));
    let best: Support | null = null;
    for (let i = from; i <= to; i++) {
      const cx = this.xAt(i);
      if (cx < this.rect.left || cx > this.rect.left + this.rect.width) continue;
      const dx = x - cx;
      // A ball flush against the card's side only touches the edge; rounding can put it a hair past r.
      if (dx * dx >= r * r) continue;
      // Balls press slightly into deep snow.
      const sink = Math.min(this.depth[i] * 0.35, r * 0.3);
      const y = this.baseY(cx) - this.depth[i] + sink - Math.sqrt(r * r - dx * dx);
      if (!best || y < best.y) best = { y, nx: dx / r };
    }
    return best;
  }

  fill(share = 1) {
    for (let i = 0; i < this.depth.length; i++) this.depth[i] = Math.max(this.drift[i], this.cap[i] * share);
  }
}

/** Quarter ellipse from a blunt face at 0 to full depth at 1. */
function roundOff(t: number) {
  const edge = 1 - Math.min(1, t);
  return Math.sqrt(1 - edge * edge * 0.94);
}

function sample(values: ArrayLike<number>, u: number) {
  const f = u * (values.length - 1);
  const i = Math.min(Math.floor(f), values.length - 2);
  return values[i] + (values[i + 1] - values[i]) * (f - i);
}
