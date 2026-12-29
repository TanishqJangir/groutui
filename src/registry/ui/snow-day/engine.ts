import type { SnowConfig } from "./config";
import { clamp, createRandom, ease, squashY } from "./math";
import { Pile } from "./pile";
import type { Ball, Crumb, Flake, Prop, Rect, Snowman } from "./types";

const FIXED_STEP = 1 / 120;
const MAX_FRAME = 0.05;
const MAX_CRUMBS = 180;
const PROP_LIFE = 0.9;

interface PointerSample {
  x: number;
  y: number;
  t: number;
}

/** The snow world. Knows nothing about React, the DOM or drawing; coordinates are canvas CSS px. */
export class SnowEngine {
  readonly config: SnowConfig;
  /** Snow on the card. */
  readonly pile: Pile;
  /** Snow along the bottom of the screen. */
  readonly floor: Pile;
  flakes: Flake[] = [];
  balls: Ball[] = [];
  men: Snowman[] = [];
  crumbs: Crumb[] = [];
  props: Prop[] = [];
  width = 0;
  height = 0;
  held: Ball | null = null;
  pointer = { x: 0, y: 0, vx: 0, vy: 0, inside: false };

  private random: () => number;
  private nextId = 1;
  private time = 0;
  private leftover = 0;
  private swept = { x: 0, y: 0 };
  private history: PointerSample[] = [];
  private grab = { x: 0, y: 0 };
  private gather = { mass: 0, travel: 0, x: 0, idle: 0 };
  private lastPush: { ball: Ball | null; vx: number; time: number } = { ball: null, vx: 0, time: 0 };

  constructor(config: SnowConfig, seed = Date.now()) {
    this.config = config;
    this.random = createRandom(seed);
    this.pile = new Pile(config);
    this.floor = new Pile(config, true);
  }

  // --- World -------------------------------------------------------------

  setSize(width: number, height: number) {
    if (width === this.width && height === this.height) return;
    for (const f of this.flakes) {
      f.x *= width / (this.width || width);
      f.y *= height / (this.height || height);
    }
    if (this.width > 0) {
      for (const thing of [...this.balls, ...this.crumbs, ...this.props]) {
        if (thing === this.held || !this.onFloor(thing)) continue;
        thing.x *= width / this.width;
        thing.y += height - this.height;
      }
    }
    this.width = width;
    this.height = height;
    this.floor.setRect({ left: 0, top: height, width, height: 0 });
  }

  /** The snow that something at this point rests on, or would fall to. */
  private pileAt(x: number, y: number) {
    return this.pile.covers(x) && y < this.pile.baseY(x) + 16 ? this.pile : this.floor;
  }

  private onFloor(thing: { x: number; y: number }) {
    return this.pileAt(thing.x, thing.y) === this.floor;
  }

  /** Where ball b would rest at x. Judged from where it is now, so nothing jumps onto the card from below. */
  private ground(b: Ball, x = b.x) {
    const card = this.pile.support(x, b.r);
    if (card && (b.y <= card.y + b.r || !this.onFloor(b))) return { ...card, pile: this.pile };
    const floor = this.floor.support(x, b.r);
    return floor && { ...floor, pile: this.floor };
  }

  /** Landing speed after falling the break height. */
  private get breakSpeed() {
    const { gravity, breakHeight } = this.config.ball;
    return Math.sqrt(2 * gravity * breakHeight);
  }

  /** Move the card. Everything resting on it moves along. */
  setCard(rect: Rect) {
    const old = this.pile.rect;
    if (old.left === rect.left && old.top === rect.top && old.width === rect.width && old.height === rect.height)
      return;
    if (old.width > 0) {
      const scale = rect.width / old.width;
      const moveX = (x: number) => rect.left + (x - old.left) * scale;
      const dy = rect.top - old.top;
      for (const b of this.balls) {
        if (b.state === "held" || this.onFloor(b)) continue;
        b.x = moveX(b.x);
        b.y += dy;
      }
      for (const thing of [...this.crumbs, ...this.props]) {
        if (this.onFloor(thing)) continue;
        thing.x = moveX(thing.x);
        thing.y += dy;
      }
    }
    this.pile.setRect(rect);
  }

  /** Advance by real elapsed seconds in fixed steps. */
  advance(elapsed: number) {
    this.leftover += Math.min(elapsed, MAX_FRAME);
    while (this.leftover >= FIXED_STEP) {
      this.step(FIXED_STEP);
      this.leftover -= FIXED_STEP;
    }
  }

  step(dt: number) {
    this.time += dt;
    const { firstFill, refill } = this.config.pile;
    const seconds = this.time < firstFill ? firstFill : refill;
    this.pile.grow(dt, seconds);
    this.floor.grow(dt, seconds);
    this.stepFlakes(dt);
    this.stepPointer(dt);
    for (const b of [...this.balls]) {
      if (b.state === "free") this.stepFree(b, dt);
      else if (b.state === "melting") this.stepMelting(b, dt);
    }
    this.collideBalls();
    for (const man of [...this.men]) this.stepMan(man, dt);
    this.stepCrumbs(dt);
    this.stepProps(dt);
    this.pile.relax(dt);
    this.floor.relax(dt);
  }

  // --- Falling snow ------------------------------------------------------

  private spawnFlake(anywhere: boolean): Flake {
    const c = this.config.flakes;
    const near = this.random() ** 1.6;
    const pick = (lo: number, hi: number) => lo + (hi - lo) * clamp(near + (this.random() - 0.5) * 0.3, 0, 1);
    return {
      x: this.random() * this.width,
      y: anywhere ? this.random() * this.height : -4,
      r: pick(c.minRadius, c.maxRadius),
      alpha: pick(c.minAlpha, c.maxAlpha),
      speed: pick(c.minSpeed, c.maxSpeed),
      phase: this.random() * Math.PI * 2,
      swayRate: 0.4 + this.random() * 0.8,
      gustX: 0,
      gustY: 0,
    };
  }

  private stepFlakes(dt: number) {
    const c = this.config.flakes;
    const target = Math.round(this.width * this.height * c.density);
    if (this.flakes.length < target) {
      const first = this.flakes.length === 0;
      while (this.flakes.length < target) this.flakes.push(this.spawnFlake(first));
    }
    if (this.flakes.length > target) this.flakes.length = target;
    const { pointer, pile } = this;
    for (let i = 0; i < this.flakes.length; i++) {
      const f = this.flakes[i];
      if (pointer.inside) {
        const d = Math.hypot(f.x - pointer.x, f.y - pointer.y);
        if (d < c.gustRadius) {
          const push = (1 - d / c.gustRadius) ** 2 * c.gustStrength * ease(12, dt);
          f.gustX += pointer.vx * push;
          f.gustY += pointer.vy * push;
        }
      }
      f.gustX *= Math.exp(-2 * dt);
      f.gustY *= Math.exp(-2 * dt);
      f.x += (Math.sin(this.time * f.swayRate + f.phase) * c.sway + f.gustX) * dt;
      f.y += (f.speed + f.gustY) * dt;
      if (f.x < -4) f.x = this.width + 4;
      if (f.x > this.width + 4) f.x = -4;
      const { left, width } = pile.rect;
      const overCard = f.x > left && f.x < left + width;
      const surface = overCard ? pile.surfaceY(f.x) : Infinity;
      // The card is opaque: flakes that start behind it simply go back to the top.
      const landed = f.y >= surface && f.y < surface + 6;
      const behind = f.y >= surface && f.y < pile.rect.top + this.pile.rect.height;
      if (landed && !pile.isFull(f.x)) pile.add(f.x, c.landingMass * f.r, 4);
      const grounded = !landed && !behind && f.y >= this.floor.surfaceY(f.x);
      if (grounded && !this.floor.isFull(f.x)) this.floor.add(f.x, c.landingMass * f.r, 4);
      if (landed || behind || grounded) this.flakes[i] = this.spawnFlake(false);
    }
  }

  // --- Pointer -----------------------------------------------------------

  pointerMove(x: number, y: number, seconds: number) {
    const p = this.pointer;
    if (!p.inside) this.swept = { x, y };
    p.inside = true;
    p.x = x;
    p.y = y;
    this.history.push({ x, y, t: seconds });
    while (this.history.length > 2 && seconds - this.history[0].t > this.config.ball.throwWindow) {
      this.history.shift();
    }
    const v = this.pointerVelocity(seconds);
    p.vx = v.x;
    p.vy = v.y;
  }

  pointerLeave() {
    this.pointer.inside = false;
    this.pointer.vx = 0;
    this.pointer.vy = 0;
    this.history = [];
    this.dropGather();
  }

  /** Recency-weighted mean of recent movement; zero once the pointer has rested. */
  private pointerVelocity(now: number) {
    const { throwWindow } = this.config.ball;
    let x = 0;
    let y = 0;
    let total = 0;
    for (let i = 1; i < this.history.length; i++) {
      const a = this.history[i - 1];
      const b = this.history[i];
      const dt = b.t - a.t;
      const age = now - b.t;
      if (dt <= 0 || age > throwWindow) continue;
      const weight = dt * (1 - 0.7 * (age / throwWindow));
      x += ((b.x - a.x) / dt) * weight;
      y += ((b.y - a.y) / dt) * weight;
      total += weight;
    }
    return total > 0 ? { x: x / total, y: y / total } : { x: 0, y: 0 };
  }

  private ballAt(x: number, y: number) {
    for (let i = this.balls.length - 1; i >= 0; i--) {
      const b = this.balls[i];
      if (b.state !== "melting" && Math.hypot(b.x - x, b.y - y) <= b.r + 4) return b;
    }
    return null;
  }

  private snowAt(x: number, y: number) {
    const { pile } = this;
    if (this.pileAt(x, y) !== pile || pile.depthAt(x) < this.config.pointer.minGrabDepth) return false;
    return y > pile.surfaceY(x) - 4 && y < pile.baseY(x) + 3;
  }

  cursor(): "" | "grab" | "grabbing" {
    if (this.held) return "grabbing";
    if (!this.pointer.inside) return "";
    const { x, y } = this.pointer;
    return this.ballAt(x, y) || this.snowAt(x, y) ? "grab" : "";
  }

  /** Try to pick something up. True when the snow took the press. */
  pointerDown(x: number, y: number, seconds: number) {
    this.pointerMove(x, y, seconds);
    this.swept = { x, y };
    let ball = this.ballAt(x, y);
    if (ball) {
      const target = ball;
      const man = this.men.find((m) => m.balls.includes(target));
      if (man) {
        if (man.balls.at(-1) !== target) {
          this.collapse(man, 0);
          return true;
        }
        this.detachTop(man);
      }
    } else {
      if (!this.snowAt(x, y)) return false;
      const mass = this.pile.take(x, 12, this.config.pointer.handful);
      if (mass < 30) return false;
      ball = this.addBall(x, y, mass);
    }
    ball.state = "held";
    ball.grounded = false;
    this.held = ball;
    this.grab = { x: x - ball.x, y: y - ball.y };
    this.dropGather();
    return true;
  }

  pointerUp(seconds: number) {
    const ball = this.held;
    if (!ball) return;
    const { maxThrow, throwScale } = this.config.ball;
    const v = this.pointerVelocity(seconds);
    const speed = Math.hypot(v.x, v.y) * throwScale;
    const scale = speed > maxThrow ? (throwScale * maxThrow) / speed : throwScale;
    ball.vx = v.x * scale;
    ball.vy = v.y * scale;
    // Letting go while touching a snowman is not a throw at it.
    const touching = this.men
      .flatMap((m) => m.balls)
      .find((o) => Math.hypot(o.x - ball.x, o.y - ball.y) < o.r + ball.r + 10 && (o.x - ball.x) * ball.vx > 0);
    if (touching) ball.vx = 0;
    this.release();
  }

  /** Let go without throwing. */
  release() {
    if (this.held?.state === "held") this.held.state = "free";
    this.held = null;
  }

  private stepPointer(dt: number) {
    const p = this.pointer;
    const newest = this.history.at(-1);
    if (newest) {
      const fade = Math.exp(-18 * dt);
      p.vx *= fade;
      p.vy *= fade;
    }
    if (this.held) {
      this.moveHeld(this.held);
      this.swept = { x: p.x, y: p.y };
      return;
    }
    if (!p.inside) return;
    const dx = p.x - this.swept.x;
    const dy = p.y - this.swept.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.01) {
      this.gather.idle += dt;
      if (this.gather.idle > this.config.pointer.patience) this.dropGather();
      return;
    }
    this.gather.idle = 0;
    const v = this.recentVelocity();
    const speed = Math.hypot(v.x, v.y);
    // Test the whole path, so a fast sweep leaves no gaps.
    const steps = Math.ceil(distance / 3);
    const { x, y } = this.swept;
    for (let i = 1; i <= steps; i++) {
      this.sweep(x + (dx * i) / steps, y + (dy * i) / steps, dx / steps, speed);
    }
    this.swept = { x: p.x, y: p.y };
  }

  private recentVelocity() {
    return this.pointerVelocity(this.history.at(-1)?.t ?? 0);
  }

  private sweep(x: number, y: number, dx: number, speed: number) {
    const { pile, gather } = this;
    const c = this.config.pointer;
    if (this.pileAt(x, y) === this.floor) {
      // Snow on the floor is only wiped away; balls are made on the card.
      if (y > this.floor.surfaceY(x) - c.wipeReach) this.floor.wipe(x, c.wipe);
      return;
    }
    if (Math.abs(dx) < 0.05 || !pile.covers(x)) return;
    const dir = Math.sign(dx);
    const base = pile.baseY(x);

    // The pointer pushes a ball it is travelling behind, low down where snow is rolled.
    let pushed: Ball | null = null;
    for (const b of this.balls) {
      // Only from behind: a pointer near the middle is reaching in to grab.
      if (b.state !== "free" || (b.x - x) * dir < b.r * 0.3 || this.pileAt(b.x, b.y) !== pile) continue;
      // Small hops over lumps do not break contact.
      if (!b.grounded && b.y + b.r < pile.surfaceY(b.x) - 8) continue;
      // Short enough that a pushed ball always stays within grabbing range.
      const reach = b.r * 0.75 + 4;
      // A ball that has rolled a little ahead still collects what the pointer sweeps.
      if ((b.x - x) * dir > reach + 30 || y > base + 14) continue;
      // Low on the ball, or for a small one anywhere the pointer still touches snow.
      if (y < b.y - b.r * 0.4 && y < pile.surfaceY(x) - c.brush) continue;
      const to = x + dir * reach;
      // Catch up over a few px instead of jumping when the pointer comes in from above.
      const move = (to - b.x) * dir > 0 ? dir * Math.min(Math.abs(to - b.x), Math.abs(dx) * 2) : 0;
      if (move !== 0) {
        b.x += move;
        b.vx = dir * Math.min(speed * 0.25, this.config.ball.pushSpeed);
        this.roll(b, move, pile);
      }
      pushed = b.state === "free" ? b : null;
      this.lastPush = { ball: pushed, vx: this.recentVelocity().x, time: this.time };
      break;
    }

    const surface = pile.surfaceY(x);
    // At the rounded corners the brush dips with the card, or snow would stay behind there.
    const dip = y + base - pile.rect.top;
    const overlap = Math.min(base, dip + c.brush) - Math.max(surface, dip - c.brush);
    if (overlap <= 0 || y > base + c.brush) return;
    const wanted = overlap * Math.abs(dx) * 2;
    const taken = pile.take(x, c.brush, wanted);
    if (taken <= 0) return;
    if (pushed) {
      this.addMass(pushed, taken);
    } else if (speed < c.slow) {
      gather.mass += taken;
      gather.travel += Math.abs(dx);
      gather.x = x;
      if (gather.travel >= c.startTravel && gather.mass >= c.startMass) {
        const ball = this.addBall(x, 0, gather.mass);
        ball.x = x + dir * (ball.r * 0.75 + 4);
        ball.y = pile.support(ball.x, ball.r)?.y ?? base - ball.r;
        ball.grounded = true;
        ball.vx = dir * Math.min(speed * 0.25, this.config.ball.pushSpeed);
        gather.mass = 0;
        gather.travel = 0;
      }
    } else {
      pile.add(x + dir * 16, taken * 0.85, 10);
      this.spray(x, surface, taken * 0.15, 1, dir * speed * 0.25, 90);
    }
  }

  /** Loose snow that never became a ball settles where the pointer stopped. */
  private dropGather() {
    const { mass, x } = this.gather;
    if (mass > 0) this.pile.add(x, mass, 10);
    this.gather = { mass: 0, travel: 0, x: 0, idle: 0 };
  }

  private moveHeld(b: Ball) {
    const p = this.pointer;
    const tx = p.x - this.grab.x;
    const ty = p.y - this.grab.y;
    const fromX = b.x;
    const fromY = b.y;
    const steps = Math.max(1, Math.ceil(Math.hypot(tx - b.x, ty - b.y) / 4));
    for (let i = 1; i <= steps && b.state === "held"; i++) {
      const x = fromX + ((tx - fromX) * i) / steps;
      let y = fromY + ((ty - fromY) * i) / steps;
      const rest = this.ground(b, x);
      const past = rest?.pile === this.pile && y > rest.y + b.r * 2 + this.pile.rect.height;
      const touching = rest !== null && y > rest.y && !past;
      if (touching) y = rest.y;
      const dx = x - b.x;
      b.x = x;
      b.y = y;
      if (touching) this.roll(b, dx, rest.pile);
      if (b.state !== "held") return;
      this.heldAgainstMen(b);
    }
    // Mouse events arrive in jumps, so the ball's own per-step speed would spike.
    b.vx = p.vx;
    b.vy = p.vy;
  }

  private heldAgainstMen(b: Ball) {
    for (const man of [...this.men]) {
      for (const other of man.balls) {
        const dx = b.x - other.x;
        const dy = b.y - other.y;
        const d = Math.hypot(dx, dy) || 1;
        const overlap = b.r + other.r - d;
        if (overlap <= 0) continue;
        if (other === man.balls.at(-1) && -dy / d > this.config.man.contactNormal) {
          b.y -= overlap;
          continue;
        }
        // A ball in hand slides along the snowman's side and only makes it rock.
        const side = dx < 0 ? -1 : 1;
        b.x = other.x + side * Math.sqrt(Math.max(0, (b.r + other.r) ** 2 - dy * dy));
        this.sway(man, -side * 0.25);
      }
    }
  }

  private sway(man: Snowman, push: number) {
    const { maxSway, maxTilt } = this.config.man;
    if (man.lean * push > 0 && Math.abs(man.lean) > maxTilt) return;
    man.leanV = clamp(man.leanV + push, -maxSway, maxSway);
  }

  // --- Snowballs ---------------------------------------------------------

  private radius(mass: number) {
    return Math.sqrt(mass / (this.config.ball.density * Math.PI));
  }

  addBall(x: number, y: number, mass: number): Ball {
    const ball: Ball = {
      id: this.nextId++,
      x,
      y,
      vx: 0,
      vy: 0,
      mass,
      r: this.radius(mass),
      angle: 0,
      seed: Math.floor(this.random() * 1e6),
      grounded: false,
      state: "free",
      meltAge: 0,
      meltMass: 0,
      meltSpread: 0,
      squash: 0,
      offsetX: 0,
      gap: 0,
    };
    this.balls.push(ball);
    const loose = this.balls.filter((b) => b.state === "free" && b !== ball);
    if (loose.length >= this.config.ball.maxLoose) this.crumble([loose[0]]);
    return ball;
  }

  private removeBall(b: Ball) {
    this.balls = this.balls.filter((other) => other !== b);
    if (this.held === b) this.held = null;
  }

  private addMass(b: Ball, mass: number) {
    b.mass += mass;
    b.r = this.radius(b.mass);
    if (b.r * 2 > this.config.ball.maxDiameter) this.crumble([b]);
  }

  /** Turn with the ground and pick up the snow rolled over. */
  private roll(b: Ball, dx: number, pile: Pile) {
    if (dx === 0) return;
    const { layer, layerPerRadius } = this.config.ball;
    b.angle += dx / b.r;
    if (pile === this.floor) return;
    const wanted = Math.abs(dx) * (layer + layerPerRadius * b.r);
    this.addMass(b, pile.take(b.x, Math.max(4, b.r * 0.5), wanted));
  }

  private stepFree(b: Ball, dt: number) {
    const c = this.config.ball;
    b.vy += c.gravity * dt;
    const drag = Math.exp(-c.airDrag * dt);
    b.vx *= drag;
    b.vy *= drag;
    const steps = Math.max(1, Math.ceil((Math.hypot(b.vx, b.vy) * dt) / (b.r * 0.5)));
    const h = dt / steps;
    b.grounded = false;
    const { left, width } = this.pile.rect;
    const push = this.lastPush;
    for (let i = 0; i < steps; i++) {
      const over = b.x < left ? -1 : b.x > left + width ? 1 : 0;
      if (over && push.ball === b && this.time - push.time < 0.1) {
        // Swept off the edge: how far it flies depends on how fast the pointer was going.
        b.vx = over * Math.max(over * b.vx, Math.min(over * push.vx * c.fling, c.maxFling));
      }
      const dx = b.vx * h;
      b.x += dx;
      b.y += b.vy * h;
      // Near the floor the sides of the screen are walls; a high throw still flies out.
      if (b.y + b.r > this.height - 40 && b.y < this.height) this.keepOnScreen(b);
      const rest = this.ground(b);
      if (!rest || b.y < rest.y) {
        b.angle += dx / b.r / 2;
        this.hitCardSide(b);
        continue;
      }
      const impact = b.vy;
      b.y = rest.y;
      b.grounded = true;
      if (impact > this.breakSpeed) {
        this.crumble([b]);
        return;
      }
      if (impact > c.shed) this.shed(b, (impact - c.shed) / (this.breakSpeed - c.shed));
      b.vy = impact > 140 ? -impact * c.restitution : 0;
      if (impact > 60) b.vx *= 0.6;
      this.roll(b, dx, rest.pile);
      if (b.state !== "free") return;
      if (over && rest.pile === this.pile) {
        // Nothing under its middle any more: it tips over the edge freely instead of rolling down the corner.
        b.vx = over * Math.max(c.tipSpeed, over * b.vx) + c.gravity * rest.nx * h;
        // Already moving down along the corner, so it does not hang for a moment when it comes free.
        b.vy = Math.min(400, (Math.abs(b.vx) * Math.abs(rest.nx)) / Math.sqrt(Math.max(0.05, 1 - rest.nx ** 2)));
        continue;
      }
      b.vx += c.gravity * c.slopePull * rest.nx * h;
      b.vx *= Math.exp(-c.rollDrag * h);
      if (Math.abs(b.vx) < 10 && Math.abs(rest.nx) < 0.25) b.vx = 0;
    }
    if (b.y > this.height + b.r + 20 || b.x < -b.r - 40 || b.x > this.width + b.r + 40) this.removeBall(b);
  }

  private keepOnScreen(b: Ball) {
    const x = clamp(b.x, b.r, Math.max(b.r, this.width - b.r));
    if (x !== b.x) b.vx = 0;
    b.x = x;
  }

  /** Beside the card rather than on it: slide down its side. */
  private hitCardSide(b: Ball) {
    const { left, width, top } = this.pile.rect;
    if (b.y < top + b.r || b.y > top + this.pile.rect.height) return;
    if (b.x <= left - b.r || b.x >= left + width + b.r) return;
    // Let go in front of the card: it just falls to the floor.
    if (b.x > left && b.x < left + width) return;
    const side = b.x <= left ? -1 : 1;
    b.x = side < 0 ? Math.min(b.x, left - b.r) : Math.max(b.x, left + width + b.r);
    // Only a ball coming at the card loses its speed to it, not one on its way out.
    if (b.vx * side < 0) b.vx *= -0.2;
  }

  /** A hard landing knocks lumps off. */
  private shed(b: Ball, hardness: number) {
    const lost = b.mass * Math.min(0.45, 0.06 + 0.3 * hardness);
    b.mass -= lost;
    b.r = this.radius(b.mass);
    this.spray(b.x, b.y + b.r * 0.6, lost, 4 + Math.round(hardness * 6), b.vx * 0.3, 160);
  }

  private collideBalls() {
    const c = this.config;
    for (let i = 0; i < this.balls.length; i++) {
      for (let j = i + 1; j < this.balls.length; j++) {
        const a = this.balls[i];
        const b = this.balls[j];
        if (!a || !b || a.state === "melting" || b.state === "melting") continue;
        if (a.state === "stacked" && b.state === "stacked") continue;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const overlap = a.r + b.r - d;
        if (overlap <= 0) continue;
        const nx = dx / d;
        const ny = dy / d;
        const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
        const upper = dy < 0 ? b : a;
        const lower = upper === a ? b : a;
        if (Math.abs(ny) > c.man.contactNormal && this.tryStack(upper, lower)) continue;

        const man = this.men.find((m) => m.balls.includes(a) || m.balls.includes(b));
        if (man) {
          const loose = a.state === "stacked" ? b : a;
          const sign = loose === a ? 1 : -1;
          if (loose.state === "held") continue; // handled while it is dragged
          if (Math.abs(closing * nx) > c.man.knock || closing > c.man.stackSpeed * 1.3) {
            this.collapse(man, loose.vx * 0.4);
            loose.vx *= 0.35;
            continue;
          }
          loose.x -= nx * overlap * sign;
          loose.y -= Math.max(0, ny * sign) * overlap;
          if (closing > 0) this.sway(man, loose.vx / 220);
          if (closing > 0) {
            loose.vx -= nx * closing * (1 + c.ball.contactRestitution) * sign;
            loose.vy -= ny * closing * (1 + c.ball.contactRestitution) * sign;
          }
          continue;
        }

        const wa = a.state === "held" ? 0 : 1 / a.mass;
        const wb = b.state === "held" ? 0 : 1 / b.mass;
        const w = wa + wb;
        if (w === 0) continue;
        a.x -= nx * overlap * (wa / w);
        a.y -= ny * overlap * (wa / w);
        b.x += nx * overlap * (wb / w);
        b.y += ny * overlap * (wb / w);
        if (closing <= 0) continue;
        if (a.state === "held" || b.state === "held") {
          // Touching a ball with the one in hand shifts it a little; it does not shoot off.
          const nudge = Math.min(closing * c.ball.nudge, c.ball.maxNudge);
          const other = a.state === "held" ? b : a;
          const away = other === b ? nx : -nx;
          if (other.vx * away < nudge) other.vx = away * nudge;
          continue;
        }
        if (closing > this.breakSpeed) {
          this.crumble([a.mass < b.mass ? a : b]);
          continue;
        }
        const impulse = ((1 + c.ball.contactRestitution) * closing) / w;
        a.vx -= nx * impulse * wa;
        a.vy -= ny * impulse * wa;
        b.vx += nx * impulse * wb;
        b.vy += ny * impulse * wb;
      }
    }
  }

  // --- Snowmen -----------------------------------------------------------

  private tryStack(upper: Ball, lower: Ball) {
    const c = this.config.man;
    if (upper.state !== "free" || lower.state === "held" || lower.state === "melting") return false;
    // Whole speed, not just along the contact: a fast ball skimming a head must not stick to it.
    const speed = Math.hypot(upper.vx - lower.vx, upper.vy - lower.vy);
    if (speed > c.stackSpeed || upper.r > lower.r * c.maxSizeRatio) return false;
    let man = this.men.find((m) => m.balls.includes(lower));
    if (man ? man.balls.at(-1) !== lower : !lower.grounded || Math.abs(lower.vx) > 60) return false;
    if (!man) {
      man = {
        id: this.nextId++,
        balls: [lower],
        age: 0,
        hadFace: false,
        features: 0,
        lean: 0,
        leanV: 0,
        gazeX: 0,
        gazeY: 0,
      };
      lower.state = "stacked";
      this.men.push(man);
    }
    man.hadFace = man.features > 0.5;
    man.age = 0;
    man.balls.push(upper);
    man.leanV += clamp(upper.vx / 400, -0.6, 0.6);
    upper.state = "stacked";
    upper.offsetX = upper.x - lower.x;
    upper.gap = Math.hypot(upper.offsetX, upper.y - lower.y);
    upper.vx = 0;
    upper.vy = 0;
    lower.vx = 0;
    return true;
  }

  private detachTop(man: Snowman) {
    man.balls.pop();
    man.age = 0;
    man.hadFace = false;
    man.features = 0;
    if (man.balls.length > 1) return;
    man.balls[0].state = "free";
    this.men = this.men.filter((m) => m !== man);
  }

  /** Which ball carries the face right now. Until a third ball settles it stays on the old head. */
  headIndex(man: Snowman) {
    const top = man.balls.length - 1;
    return man.hadFace && man.age < this.config.man.refaceShow ? top - 1 : top;
  }

  hasScarf(man: Snowman) {
    return this.headIndex(man) === 2;
  }

  private stepMan(man: Snowman, dt: number) {
    const c = this.config.man;
    man.age += dt;
    if (man.balls.length > c.maxTiers && man.age > c.fourthDelay) {
      this.collapse(man, 0);
      return;
    }

    man.leanV += (-c.leanSpring * man.lean - c.leanDamping * man.leanV) * dt;
    man.lean += man.leanV * dt;

    const base = man.balls[0];
    const rest = this.ground(base);
    if (!rest) {
      this.collapse(man, 0);
      return;
    }
    base.y += (rest.y - base.y) * ease(25, dt);
    let moment = 0;
    let above = 0;
    for (let i = 1; i < man.balls.length; i++) {
      const b = man.balls[i];
      const below = man.balls[i - 1];
      const fitting = below.r * c.minSizeRatio;
      if (i < c.maxTiers && b.r < fitting) {
        b.r += (fitting - b.r) * ease(c.swellRate, dt);
        b.mass = this.config.ball.density * Math.PI * b.r * b.r;
      }
      const limit = below.r * c.maxOffset;
      b.offsetX += (clamp(b.offsetX, -limit, limit) - b.offsetX) * ease(9, dt);
      b.gap += (c.overlap * (b.r + below.r) - b.gap) * ease(16, dt);
      b.x = below.x + b.offsetX + Math.sin(man.lean) * b.gap;
      b.y = below.y - Math.sqrt(Math.max(1, b.gap * b.gap - b.offsetX * b.offsetX)) * Math.cos(man.lean);
      moment += (b.x - base.x) * b.mass;
      above += b.mass;
    }
    // Falls once the weight above hangs past what the bottom ball can carry.
    const settled = man.age > 0.5;
    if ((settled && Math.abs(moment / above) > base.r * 0.75) || Math.abs(man.lean) > 0.5) {
      this.collapse(man, Math.sign(man.lean) * 120);
      return;
    }

    // A fourth ball ends in a collapse at once, so its face stays put.
    const reface = man.hadFace && man.balls.length <= c.maxTiers;
    const showing = reface ? man.age < c.refaceHide || man.age > c.refaceShow : man.hadFace || man.age > c.faceDelay;
    man.features = clamp(man.features + (showing ? dt / c.popTime : -dt / 0.1), 0, 1);

    const head = man.balls[this.headIndex(man)];
    let gx = 0;
    let gy = 0;
    if (this.pointer.inside) {
      const dx = this.pointer.x - head.x;
      const dy = this.pointer.y - head.y;
      const reach = Math.sqrt(dx * dx + dy * dy + c.gazeReach * c.gazeReach);
      gx = dx / reach;
      gy = dy / reach;
    }
    man.gazeX += (gx - man.gazeX) * ease(c.gazeRate, dt);
    man.gazeY += (gy - man.gazeY) * ease(c.gazeRate, dt);
  }

  private collapse(man: Snowman, push: number) {
    this.men = this.men.filter((m) => m !== man);
    const head = man.balls[this.headIndex(man)];
    if (man.features > 0.5) {
      const drop = (kind: Prop["kind"], x: number, y: number, size: number) =>
        this.props.push({
          kind,
          x,
          y,
          vx: push * 0.3 + (this.random() - 0.5) * 60,
          vy: this.random() * 30,
          angle: (this.random() - 0.5) * 0.8,
          spin: (this.random() - 0.5) * 5,
          size,
          age: 0,
        });
      drop("nose", head.x + head.r * 0.4, head.y, head.r);
      const arms = man.balls[Math.max(0, this.headIndex(man) - 1)];
      drop("arm", arms.x - arms.r, arms.y, arms.r);
      drop("arm", arms.x + arms.r, arms.y, arms.r);
      if (this.hasScarf(man)) {
        drop("scarf", head.x, head.y + head.r * 0.8, head.r);
        drop("tail", head.x + head.r * 0.4, head.y + head.r * 1.3, head.r);
      }
    }
    this.crumble(man.balls, push);
  }

  /** Balls sink into one heap within a fraction of a second, throwing a few lumps clear. */
  private crumble(balls: Ball[], push = 0) {
    // Part of the snow is lost for good, so what is rolled from the heap is always less than what broke.
    for (const b of balls) b.mass *= this.config.ball.keep;
    const total = balls.reduce((sum, b) => sum + b.mass, 0);
    // Starts a little too steep, then slumps to its resting slope.
    const spread = 0.95 * Math.sqrt(total);
    for (const b of balls) {
      const loose = b.mass * 0.08;
      this.spray(b.x, b.y + b.r * 0.5, loose, 9, push, 95, b.r * 0.7);
      b.state = "melting";
      b.meltAge = 0;
      b.vx = 0;
      b.vy = 0;
      b.mass -= loose;
      b.meltMass = b.mass;
      b.meltSpread = spread;
      if (this.held === b) this.held = null;
    }
  }

  private stepMelting(b: Ball, dt: number) {
    const duration = this.config.man.collapseTime;
    // Eased at both ends, so the ball gives way and the heap settles without a jolt.
    const eased = (t: number) => t * t * (3 - 2 * t);
    const before = eased(Math.min(1, b.meltAge / duration));
    b.meltAge += dt;
    const melted = eased(Math.min(1, b.meltAge / duration));
    const mass = b.meltMass * (melted - before);
    // Balls still in the air stay round; the rising heap swallows them.
    if (b.grounded) b.squash = melted;
    const pile = this.pileAt(b.x, b.y);
    // One that bursts high above the floor comes down as lumps instead.
    if (pile.baseY(b.x) - b.y < 220) {
      pile.add(b.x, mass, b.meltSpread * (0.7 + 0.3 * melted));
      b.vy += this.config.ball.gravity * dt;
      // Falls until its flattening underside meets the ground.
      b.y = Math.max(b.y, Math.min(b.y + b.vy * dt, pile.baseY(b.x) - b.r * squashY(b.squash)));
    } else if (this.random() < 0.3) {
      this.spray(b.x, b.y, mass * 3, 1, 0, 120);
    }
    b.mass = Math.max(0, b.mass - mass);
    if (b.meltAge >= duration) this.removeBall(b);
  }

  // --- Debris ------------------------------------------------------------

  private spray(x: number, y: number, mass: number, count: number, vx: number, speed: number, clear = 0) {
    if (this.crumbs.length + count > MAX_CRUMBS) {
      const pile = this.pileAt(x, y);
      pile.add(clamp(x, pile.start, pile.end), mass, 12);
      return;
    }
    const shares = Array.from({ length: count }, () => 0.3 + this.random());
    const total = shares.reduce((a, b) => a + b, 0);
    for (const share of shares) {
      const m = (mass * share) / total;
      const side = this.random() < 0.5 ? -1 : 1;
      this.crumbs.push({
        x: x + side * (clear + this.random() * 10),
        y: y - this.random() * 6,
        vx: vx + side * speed * (0.3 + this.random() * 0.7),
        vy: -speed * (0.4 + this.random() * 0.9),
        r: clamp(this.radius(m), 1, 7),
        mass: m,
        seed: Math.floor(this.random() * 1e6),
      });
    }
  }

  private stepCrumbs(dt: number) {
    this.crumbs = this.crumbs.filter((k) => {
      k.vy += this.config.ball.gravity * 0.7 * dt;
      k.x += k.vx * dt;
      k.y += k.vy * dt;
      const pile = this.pileAt(k.x, k.y);
      if (k.vy > 0 && k.y >= pile.surfaceY(k.x)) {
        pile.add(k.x, k.mass, Math.max(8, k.r * 3));
        return false;
      }
      return k.y < this.height + 10;
    });
  }

  private stepProps(dt: number) {
    this.props = this.props.filter((p) => {
      p.age += dt;
      const floor = this.pileAt(p.x, p.y).surfaceY(p.x) + 3;
      if (p.y < floor) {
        p.vy += this.config.ball.gravity * 0.5 * dt;
        p.x += p.vx * dt;
        p.y = Math.min(floor, p.y + p.vy * dt);
        p.angle += p.spin * dt;
      }
      return p.age < PROP_LIFE;
    });
  }
}
