export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface Flake {
  x: number;
  y: number;
  r: number;
  alpha: number;
  speed: number;
  phase: number;
  swayRate: number;
  gustX: number;
  gustY: number;
}

export interface Ball {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  mass: number;
  r: number;
  angle: number;
  seed: number;
  grounded: boolean;
  state: "free" | "held" | "stacked" | "melting";
  /** Seconds since melting began. */
  meltAge: number;
  /** Mass and heap half-width captured when melting began. */
  meltMass: number;
  meltSpread: number;
  /** 0 round .. 1 flattened into the heap. */
  squash: number;
  /** Stacked balls: horizontal offset from, and distance to, the ball below. */
  offsetX: number;
  gap: number;
}

export interface Snowman {
  id: number;
  /** Bottom to top. */
  balls: Ball[];
  age: number;
  hadFace: boolean;
  features: number;
  lean: number;
  leanV: number;
  gazeX: number;
  gazeY: number;
}

export interface Crumb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  mass: number;
  seed: number;
}

/** A scarf, nose or arm that falls when a snowman collapses. */
export interface Prop {
  kind: "scarf" | "tail" | "nose" | "arm";
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  spin: number;
  size: number;
  age: number;
}
