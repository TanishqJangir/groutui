import type { SnowEngine } from "./engine";
import { createRandom, squashY } from "./math";
import type { Pile } from "./pile";
import type { Ball, Prop, Snowman } from "./types";

const SNOW = "#e9e9e7";
const SHADE = "214, 214, 213";
const TWIG = "#45423f";
const EYE = "#3b3936";
const NOSE = "#d97757";
const SCARF = "#da7656";
const SCARF_DARK = "#c4603f";
const GRAIN = 128;

/** Progress of one part popping out: starts at `from`, runs a little past full size and settles. */
function pop(t: number, from: number, to: number) {
  const u = Math.min(1, Math.max(0, (t - from) / (to - from))) - 1;
  return 1 + 2.4 * u ** 3 + 1.4 * u ** 2;
}

/** Speckle that keeps large snow areas from looking like flat vector shapes. */
function createGrain() {
  const tile = document.createElement("canvas");
  tile.width = tile.height = GRAIN;
  const ctx = tile.getContext("2d");
  if (!ctx) return tile;
  const random = createRandom(11);
  for (let i = 0; i < 1500; i++) {
    ctx.fillStyle = random() < 0.5 ? "rgba(255,255,255,0.16)" : `rgba(${SHADE},0.4)`;
    ctx.fillRect(random() * GRAIN, random() * GRAIN, 1, 1);
  }
  return tile;
}

export class SnowRenderer {
  private ctx: CanvasRenderingContext2D;
  private grain: CanvasPattern | null;
  private canvas: HTMLCanvasElement;
  private engine: SnowEngine;

  constructor(canvas: HTMLCanvasElement, engine: SnowEngine) {
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("2D canvas is not available");
    this.canvas = canvas;
    this.engine = engine;
    this.ctx = ctx;
    this.grain = ctx.createPattern(createGrain(), "repeat");
  }

  /** `offset`: how far down the scene the canvas starts, on a page longer than the window. */
  draw(offset: number, dpr: number) {
    const { ctx, engine, canvas } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(dpr, 0, 0, dpr, 0, -offset * dpr);
    this.drawFlakes();
    const stacked = new Set(engine.men.flatMap((m) => m.balls));
    for (const b of engine.balls) if (!stacked.has(b) && b !== engine.held) this.drawBall(b);
    for (const man of engine.men) this.drawMan(man);
    this.drawPile(engine.pile);
    this.drawPile(engine.floor);
    for (const p of engine.props) this.drawProp(p);
    ctx.fillStyle = SNOW;
    for (const k of engine.crumbs) {
      this.blob(k.x, k.y, k.r, k.seed, k.x * 0.05, 0.18);
      ctx.fill();
    }
    if (engine.held) this.drawBall(engine.held);
  }

  private drawFlakes() {
    const { ctx, engine } = this;
    ctx.fillStyle = SNOW;
    for (const f of engine.flakes) {
      ctx.globalAlpha = f.alpha;
      ctx.beginPath();
      // Specks rather than discs: slightly long, each at its own tilt.
      ctx.ellipse(f.x, f.y, f.r * 1.15, f.r * 0.85, f.phase, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  private drawPile(pile: Pile) {
    const { ctx } = this;
    const n = pile.depth.length;
    if (n < 2 || pile.mass() < 1) return;
    const { left, width, top } = pile.rect;
    // Shallow snow hugs the card; deep snow hangs a little past its sides and over its edge.
    const point = (i: number) => {
      const heft = Math.min(1, pile.depth[i] / 9);
      const raw = pile.xAt(i);
      const x = raw < left ? left - (left - raw) * heft : raw > left + width ? left + width + (raw - left - width) * heft : raw;
      const drop = pile.baseY(raw) - top;
      const base = top + drop * (1 - heft);
      const inset = Math.min(i, n - 1 - i) * this.engine.config.pile.step;
      const lip =
        heft * (1.5 + 2.2 * Math.sin(raw * 0.028) + 1.3 * Math.sin(raw * 0.067 + 2) + 5 * Math.exp(-inset / 14));
      return { x, top: base - pile.depth[i], bottom: base + Math.max(0, lip) + 0.6 * Math.min(1, pile.depth[i]) };
    };
    const points = Array.from({ length: n }, (_, i) => point(i));
    const path = new Path2D();
    const first = points[0];
    const last = points[n - 1];
    // Tuck the outer ends round instead of cutting them square.
    const tuck = (p: typeof first) => Math.min(5, (p.bottom - p.top) / 2);
    path.moveTo(first.x + tuck(first), first.bottom);
    path.quadraticCurveTo(first.x, first.bottom, first.x, first.bottom - tuck(first));
    path.lineTo(first.x, first.top);
    for (let i = 1; i < n - 1; i++) {
      path.quadraticCurveTo(
        points[i].x,
        points[i].top,
        (points[i].x + points[i + 1].x) / 2,
        (points[i].top + points[i + 1].top) / 2,
      );
    }
    path.lineTo(last.x, last.top);
    path.lineTo(last.x, last.bottom - tuck(last));
    path.quadraticCurveTo(last.x, last.bottom, last.x - tuck(last), last.bottom);
    for (let i = n - 5; i >= 4; i--) path.lineTo(points[i].x, points[i].bottom);
    path.closePath();
    ctx.fillStyle = SNOW;
    ctx.fill(path);

    ctx.save();
    ctx.clip(path);
    this.shadeSlopes(pile);
    if (this.grain) {
      ctx.fillStyle = this.grain;
      ctx.fill(path);
    }
    ctx.restore();
  }

  /** Light comes from the left: each side that falls away to the right gets a soft slanted facet. */
  private shadeSlopes(pile: Pile) {
    const { ctx } = this;
    const stride = 6;
    const reach = 4;
    const n = Math.floor(pile.depth.length / stride);
    const smooth = (i: number) => {
      let sum = 0;
      for (let k = -reach; k <= reach; k++) sum += pile.depth[Math.min(n - 1, Math.max(0, i + k)) * stride];
      return sum / (reach * 2 + 1);
    };
    for (let i = 1; i < n; ) {
      if (smooth(i) >= smooth(i - 1)) {
        i++;
        continue;
      }
      const from = i - 1;
      while (i < n && smooth(i) < smooth(i - 1)) i++;
      const peak = smooth(from);
      if (peak - smooth(i - 1) < 2.5) continue;
      const x0 = pile.xAt(from * stride);
      const x1 = Math.max(x0 + 40, pile.xAt((i - 1) * stride) + 50);
      const y = pile.surfaceY(x0);
      const alpha = 0.55 * Math.min(1, peak / 30);
      // Tilting the gradient axis makes the facet's edge lean.
      const g = ctx.createLinearGradient(x0 - 6, y, x1 - 6, y + (x1 - x0) * 0.7);
      g.addColorStop(0, `rgba(${SHADE},0)`);
      g.addColorStop(Math.min(0.4, 34 / (x1 - x0)), `rgba(${SHADE},${alpha})`);
      g.addColorStop(0.75, `rgba(${SHADE},${alpha * 0.8})`);
      g.addColorStop(1, `rgba(${SHADE},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x0 - peak * 1.2, y - 20, x1 - x0 + peak * 2.4, peak + 60);
    }
  }

  /** A stable, slightly lopsided outline: the seed fixes the shape, `angle` turns it. */
  private blob(x: number, y: number, r: number, seed: number, angle: number, rough = 0.012) {
    const { ctx } = this;
    const a = seed % 6.283;
    const b = (seed * 0.37) % 6.283;
    const c = (seed * 0.73) % 6.283;
    const points = r < 8 ? 9 : 22;
    const at = (i: number) => {
      const t = (i / points) * Math.PI * 2;
      const k = r * (1 + rough * (Math.sin(2 * t + a) + 0.7 * Math.sin(3 * t + b) + 0.35 * Math.sin(5 * t + c)));
      return [x + Math.cos(t + angle) * k, y + Math.sin(t + angle) * k] as const;
    };
    ctx.beginPath();
    let [px, py] = at(0);
    const [lx, ly] = at(points - 1);
    ctx.moveTo((px + lx) / 2, (py + ly) / 2);
    for (let i = 1; i <= points; i++) {
      const [nx, ny] = at(i % points);
      ctx.quadraticCurveTo(px, py, (px + nx) / 2, (py + ny) / 2);
      px = nx;
      py = ny;
    }
    ctx.closePath();
  }

  private drawBall(b: Ball) {
    const { ctx } = this;
    ctx.save();
    if (b.squash > 0) {
      ctx.translate(b.x, b.y);
      ctx.scale(1 + 0.2 * b.squash, squashY(b.squash));
      ctx.translate(-b.x, -b.y);
    }
    this.blob(b.x, b.y, b.r, b.seed, b.angle);
    ctx.fillStyle = SNOW;
    ctx.fill();
    const g = ctx.createLinearGradient(b.x - b.r * 0.5, b.y - b.r * 0.6, b.x + b.r * 0.8, b.y + b.r);
    g.addColorStop(0.45, `rgba(${SHADE},0)`);
    g.addColorStop(1, `rgba(${SHADE},0.65)`);
    ctx.fillStyle = g;
    ctx.fill();
    if (this.grain) {
      ctx.fillStyle = this.grain;
      ctx.fill();
    }
    // Keeps a ball readable in front of other snow.
    ctx.strokeStyle = "rgba(120,120,120,0.16)";
    ctx.lineWidth = 0.7;
    ctx.stroke();
    ctx.restore();
  }

  private drawMan(man: Snowman) {
    const { engine } = this;
    const faceAt = engine.headIndex(man);
    const head = man.balls[faceAt];
    const t = man.features;
    const shoulders = man.balls[Math.max(0, faceAt - 1)];
    // Drawn behind the ball, so sliding outwards looks like growing out of it.
    if (t > 0) {
      for (const side of [-1, 1]) {
        const out = pop(t, 0.3, 1);
        this.drawArm(shoulders.x + side * shoulders.r * (0.2 + 0.62 * out), shoulders.y - shoulders.r * 0.18, shoulders.r, side);
      }
    }
    // Lower balls sit in front, so each join reads as a soft crease.
    for (let i = man.balls.length - 1; i >= 0; i--) this.drawBall(man.balls[i]);
    if (t === 0) return;
    if (engine.hasScarf(man)) this.drawScarf(head, man.lean, pop(t, 0.2, 1));
    this.drawFace(head, man.gazeX, man.gazeY, t);
  }

  /** The whole face slides over the head towards the pointer, and the nose points at it. */
  private drawFace(head: Ball, gx: number, gy: number, t: number) {
    const { ctx } = this;
    const { x, y, r } = head;
    const turn = Math.min(1, Math.hypot(gx, gy));
    const cx = x + r * gx * 0.26;
    const cy = y + r * (-0.1 + gy * 0.28);
    const spread = r * 0.32 * (1 - Math.abs(gx) * 0.15);
    ctx.fillStyle = EYE;
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(cx + side * spread, cy - r * 0.27, Math.max(0.9, r * 0.1) * pop(t, 0, 0.5), 0, Math.PI * 2);
      ctx.fill();
    }
    // Facing the viewer the nose is short and droops; turned away it shows its length.
    const out = pop(t, 0.2, 0.9);
    const tx = cx + r * gx * 0.75 * out;
    const ty = cy + r * (gy * (gy < 0 ? 0.35 : 0.6) + 0.2 * (1 - turn)) * out;
    if (out > 0) this.carrot(cx, cy, tx, ty, r * 0.1 * Math.min(1, out));
  }

  private carrot(x: number, y: number, tx: number, ty: number, half: number) {
    const { ctx } = this;
    const a = Math.atan2(ty - y, tx - x);
    const px = Math.cos(a + Math.PI / 2) * half;
    const py = Math.sin(a + Math.PI / 2) * half;
    ctx.beginPath();
    ctx.arc(x, y, half, a + Math.PI / 2, a + Math.PI * 1.5);
    ctx.lineTo(tx - px * 0.45, ty - py * 0.45);
    ctx.arc(tx, ty, half * 0.45, a - Math.PI / 2, a + Math.PI / 2);
    ctx.lineTo(x + px, y + py);
    ctx.fillStyle = NOSE;
    ctx.fill();
  }

  private drawArm(x: number, y: number, r: number, side: number) {
    const { ctx } = this;
    ctx.strokeStyle = TWIG;
    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1, r * 0.085);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + side * r * 0.3, y - r * 0.05, x + side * r * 0.55, y - r * 0.38);
    ctx.moveTo(x + side * r * 0.34, y - r * 0.13);
    ctx.lineTo(x + side * r * 0.66, y - r * 0.18);
    ctx.stroke();
  }

  private drawScarf(head: Ball, lean: number, out: number) {
    const { ctx } = this;
    const r = head.r;
    ctx.save();
    ctx.translate(head.x, head.y);
    ctx.rotate(lean);
    // Unrolls from the middle of the neck.
    ctx.translate(0, r * 0.86);
    ctx.scale(out, out);
    ctx.translate(0, -r * 0.86);
    this.scarfTail(r * 0.22, r * 0.95, r);
    this.scarfBand(0, r * 0.86, r);
    ctx.restore();
  }

  private scarfBand(x: number, y: number, r: number) {
    const { ctx } = this;
    const w = r * 0.88;
    const h = r * 0.24;
    ctx.beginPath();
    ctx.moveTo(x - w, y - h * 1.1);
    ctx.quadraticCurveTo(x, y - h * 0.35, x + w, y - h * 1.1);
    ctx.lineTo(x + w * 0.98, y + h * 0.7);
    ctx.quadraticCurveTo(x, y + h * 1.6, x - w * 0.96, y + h * 0.7);
    ctx.closePath();
    ctx.fillStyle = SCARF;
    ctx.fill();
  }

  private scarfTail(x: number, y: number, r: number) {
    const { ctx } = this;
    const w = r * 0.5;
    const l = r * 1.15;
    const skew = r * 0.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y - r * 0.05);
    ctx.lineTo(x + w + skew, y + l * 0.94);
    ctx.lineTo(x + skew, y + l);
    ctx.closePath();
    ctx.fillStyle = SCARF_DARK;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,220,200,0.3)";
    ctx.lineWidth = Math.max(0.6, r * 0.05);
    ctx.beginPath();
    ctx.moveTo(x + skew * 0.6, y + l * 0.62);
    ctx.lineTo(x + w + skew * 0.6, y + l * 0.57);
    ctx.stroke();
  }

  private drawProp(p: Prop) {
    const { ctx } = this;
    ctx.save();
    ctx.globalAlpha = Math.min(1, Math.max(0, (0.9 - p.age) / 0.4));
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    if (p.kind === "nose") this.carrot(-p.size * 0.3, 0, p.size * 0.4, 0, p.size * 0.1);
    else if (p.kind === "arm") this.drawArm(0, 0, p.size, 1);
    else if (p.kind === "scarf") this.scarfBand(0, 0, p.size);
    else this.scarfTail(-p.size * 0.25, -p.size * 0.5, p.size);
    ctx.restore();
  }
}
