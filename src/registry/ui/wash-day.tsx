"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Someone has washed the day and hung it out to dry: dawn, noon, dusk and night on one line, moving in the breeze.
// The wall behind is a plain colour of your choice, and the upper part of it is left free for your words.
export function WashDay({
  wall = "light-dark(#f3d9c6, #1f2a37)",
  className = "min-h-[36rem]",
  children,
}: {
  wall?: string;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof hangOut>>(undefined);

  useEffect(() => {
    const view = hangOut(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(() => viewRef.current?.look(), [wall]);

  return (
    <div style={{ backgroundColor: wall }} className={`relative isolate w-full overflow-clip ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div ref={sceneRef} className="sticky top-0 h-full max-h-dvh overflow-hidden" />
      </div>
      {children}
    </div>
  );
}

const { abs, ceil, cos, exp, hypot, max, min, round, sin, sqrt } = Math;

const PICTURE = "/demo/wash-day/skies.webp";
const PICTURE_WIDTH = 3546;

// Lengths are in units of about the height of the page. x runs from the middle of the line, y down from the line, and z
// from the wall towards you.
const SHEETS = [
  { x: -0.76, w: 0.31, h: 0.4, pegs: 3, from: 0, wide: 794 },
  { x: -0.42, w: 0.46, h: 0.42, pegs: 4, from: 794, wide: 1120 },
  { x: 0.07, w: 0.31, h: 0.43, pegs: 3, from: 1914, wide: 690 },
  { x: 0.41, w: 0.35, h: 0.38, pegs: 3, from: 2604, wide: 942 },
];
const DAY = -0.19; // the middle of the noon sheet, which a narrow page keeps in view
const WEAVE = 0.0125; // from one point of the cloth to the next
const SLACK = 0.955; // pegged a little closer than it is wide, so that it falls in folds
const LINE_OFF = 0.06; // how far the line is from the wall
const OPEN = 0.6; // how far a fold can close, 0 for all the way
const STEP = 1 / 60;
const GRAVITY = 1.7;

type Sheet = ReturnType<typeof cut>;

function cut({ x, w, h, pegs, from, wide }: (typeof SHEETS)[number]) {
  const nx = round(w / WEAVE) + 1,
    ny = round(h / WEAVE) + 1,
    count = nx * ny;
  const at = new Float32Array(count * 3),
    before = new Float32Array(count * 3),
    facing = new Float32Array(count * 3),
    reach = new Float32Array(count), // how far a point can be from its nearest peg, so that the cloth never stretches
    nearest = new Uint16Array(count),
    uv = new Float32Array(count * 2),
    index: number[] = [];
  const held = Array.from({ length: pegs }, (_, i) => round((i * (nx - 1)) / (pegs - 1)));
  const heldX = held.map((i) => x + w / 2 + ((i / (nx - 1)) * w - w / 2) * SLACK);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const k = j * nx + i,
        across = (i / (nx - 1)) * w,
        down = (j / (ny - 1)) * h;
      at.set([x + w / 2 + (across - w / 2) * SLACK, down, LINE_OFF + 0.004 * sin(i * 0.5)], k * 3);
      facing[k * 3 + 2] = 1;
      uv.set([(from + 3 + (i / (nx - 1)) * (wide - 6)) / PICTURE_WIDTH, j / (ny - 1)], k * 2);
      const far = held.map((p) => hypot(across - (p / (nx - 1)) * w, down));
      nearest[k] = far.indexOf(min(...far));
      reach[k] = far[nearest[k]] * 1.04;
      if (i < nx - 1 && j < ny - 1) index.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx);
    }
  before.set(at);
  return { nx, ny, count, at, before, facing, reach, nearest, uv, index: new Uint16Array(index), held, heldX, dx: w / (nx - 1), dy: h / (ny - 1), w, h };
}

// How far the line lies below its middle at x: it hangs lowest there, and gives a little with the wind.
const rope = (x: number, time: number) => -0.05 * x * x + 0.0035 * sin(time * 0.9 + x * 2.2) + 0.002 * sin(time * 1.7 - x * 5);

// A breeze that comes and goes, in gusts that travel along the line.
const breeze = (x: number, time: number) =>
  max(0, 0.36 + 0.28 * sin(time * 0.5 - x * 1.7) + 0.2 * sin(time * 0.85 - x * 2.9 + 1.3) + 0.09 * sin(time * 2.1 - x * 6));

type Puff = { x: number; y: number; vx: number; vy: number };

function blow(sheet: Sheet, time: number, puff: Puff, keep = 0.992) {
  const { nx, ny, count, at, before, facing, reach, nearest, held, heldX, dx, dy } = sheet;
  const dt2 = STEP * STEP;
  const stirred = abs(puff.vx) + abs(puff.vy) > 0.02;
  // One gust for each column of points: it changes far too little from row to row to notice.
  const gusts = Array.from({ length: nx }, (_, i) => breeze(at[((ny >> 1) * nx + i) * 3], time));
  for (let k = 0; k < count; k++) {
    const a = k * 3,
      x = at[a],
      y = at[a + 1],
      z = at[a + 2];
    const vx = x - before[a],
      vy = y - before[a + 1],
      vz = z - before[a + 2];
    const gust = gusts[k % nx];
    let wx = 0.24 * gust,
      wy = 0,
      // The last part is there in still air too: it keeps the soft upright folds of cloth that hangs.
      wz = gust * (0.3 + 0.38 * sin(x * 13 - time * 2.1 + y * 4) * cos(y * 6 - time * 1.5 + x * 3)) - 0.06 + 0.13 * sin(x * 38 + 2.4 + 1.6 * sin(y * 6 + x * 3) - time * 0.25) * min(1, y * 5);
    if (stirred) {
      const near = exp(-((x - puff.x) ** 2 + (y - puff.y) ** 2) / 0.04) * 0.6;
      wx += puff.vx * near;
      wy += puff.vy * near;
      wz += (abs(puff.vx) + abs(puff.vy)) * near * 0.7;
    }
    // Cloth catches the wind that meets it face on, and lets the rest slip by.
    const n0 = facing[a],
      n1 = facing[a + 1],
      n2 = facing[a + 2];
    const push = ((wx - vx * 40) * n0 + (wy - vy * 40) * n1 + (wz - vz * 40) * n2) * 4.4;
    before[a] = x;
    before[a + 1] = y;
    before[a + 2] = z;
    at[a] = x + vx * keep + (push * n0 + wx * 0.25) * dt2;
    at[a + 1] = y + vy * keep + (push * n1 + GRAVITY) * dt2;
    at[a + 2] = z + vz * keep + push * n2 * dt2;
  }
  for (let turn = 0; turn < 4; turn++) {
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const k = j * nx + i;
        if (i < nx - 1) tie(at, k, k + 1, dx, 0.5);
        if (j < ny - 1) tie(at, k, k + nx, dy, 0.5);
        // Two apart, which makes the cloth a little stiff and its folds round.
        if (i < nx - 2) tie(at, k, k + 2, dx * 2, 0.12);
        if (j < ny - 2) tie(at, k, k + nx * 2, dy * 2, 0.06);
        // Cloth cannot pass through itself. Its points stay in order, across and down, so a sheet ripples and swings
        // but never turns inside out.
        if (i < nx - 1) part(at, k * 3, (k + 1) * 3, dx * OPEN);
        if (j < ny - 1) part(at, k * 3 + 1, (k + nx) * 3 + 1, dy * OPEN);
      }
    held.forEach((k, i) => at.set([heldX[i], rope(heldX[i], time), LINE_OFF], k * 3));
  }
  for (let k = 0; k < count; k++) {
    const a = k * 3,
      p = held[nearest[k]] * 3;
    const x = at[a] - at[p],
      y = at[a + 1] - at[p + 1],
      z = at[a + 2] - at[p + 2];
    const far = sqrt(x * x + y * y + z * z);
    if (far > reach[k]) {
      const f = reach[k] / far;
      at[a] = at[p] + x * f;
      at[a + 1] = at[p + 1] + y * f;
      at[a + 2] = at[p + 2] + z * f;
    }
    if (at[a + 2] < 0.004) at[a + 2] = 0.004; // the wall
  }
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const l = (j * nx + max(0, i - 1)) * 3,
        r = (j * nx + min(nx - 1, i + 1)) * 3,
        u = (max(0, j - 1) * nx + i) * 3,
        d = (min(ny - 1, j + 1) * nx + i) * 3;
      const ax = at[r] - at[l],
        ay = at[r + 1] - at[l + 1],
        az = at[r + 2] - at[l + 2],
        bx = at[d] - at[u],
        by = at[d + 1] - at[u + 1],
        bz = at[d + 2] - at[u + 2];
      const x = ay * bz - az * by,
        y = az * bx - ax * bz,
        z = ax * by - ay * bx,
        s = 1 / (sqrt(x * x + y * y + z * z) || 1);
      const k = (j * nx + i) * 3;
      facing[k] = x * s;
      facing[k + 1] = y * s;
      facing[k + 2] = z * s;
    }
}

// Pushes two points apart, along x or along y, where they come closer than `least`.
function part(at: Float32Array, a: number, b: number, least: number) {
  const short = (least - at[b] + at[a]) / 2;
  if (short <= 0) return;
  at[a] -= short;
  at[b] += short;
}

// Pulls two points of the cloth back to their distance.
function tie(at: Float32Array, p: number, q: number, length: number, share: number) {
  const a = p * 3,
    b = q * 3;
  const x = at[b] - at[a],
    y = at[b + 1] - at[a + 1],
    z = at[b + 2] - at[a + 2];
  const far = sqrt(x * x + y * y + z * z) || 1e-6,
    f = ((far - length) / far) * share;
  at[a] += x * f;
  at[a + 1] += y * f;
  at[a + 2] += z * f;
  at[b] -= x * f;
  at[b + 1] -= y * f;
  at[b + 2] -= z * f;
}

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uPage; // in canvas pixels
uniform vec3 uPlace; // where the middle of the line is, and how many pixels a unit has
uniform float uNight; // 1 on a dark wall
`;
const LAY = `
vec4 lay(vec3 p) {
  vec2 px = uPlace.xy + p.xy * (1. + p.z * .7) * uPlace.z;
  return vec4(px / uPage * vec2(2., -2.) + vec2(-1., 1.), -p.z, 1.);
}`;

const CLOTH_VERT = `${HEAD}
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec3 aFacing;
layout(location = 2) in vec2 aPicture;
uniform vec4 uCut; // left edge and width in the picture, then the size of the sheet
uniform float uShade; // 1 when only the shadow on the wall is wanted
out vec3 vFacing;
out vec2 vPicture, vOn;
out float vOff;
${LAY}
void main() {
  vFacing = aFacing;
  vPicture = aPicture;
  vOn = vec2((aPicture.x - uCut.x) / uCut.y, aPicture.y) * uCut.zw;
  vOff = aAt.z;
  gl_Position = lay(uShade > .5 ? vec3(aAt.xy + aAt.z * vec2(.55, .6), 0.) : aAt);
}`;

const CLOTH_FRAG = `${HEAD}
uniform sampler2D uPicture;
uniform vec4 uCut;
uniform float uShade;
in vec3 vFacing;
in vec2 vPicture, vOn;
in float vOff;
out vec4 colour;
void main() {
  if (uShade > .5) { colour = vec4(1.); return; }
  vec3 n = normalize(vFacing);
  if (n.z < 0.) n = -n;
  vec3 dye = pow(texture(uPicture, vPicture).rgb, vec3(2.2));
  // The hem: folded over, so a little deeper in colour, with a row of stitches.
  vec2 in2 = min(vOn, uCut.zw - vOn);
  float edge = min(in2.x, in2.y), along = in2.x < in2.y ? vOn.y : vOn.x;
  float fine = 1. / uPlace.z;
  dye *= 1. - .13 * (1. - smoothstep(.0085, .0085 + fine, edge));
  float stitch = smoothstep(.0008 + fine * .6, .0004, abs(edge - .0078)) * smoothstep(.25, .35, abs(fract(along * 150.) - .5));
  dye = mix(dye, dye * .55 + .3, stitch * .5);
  // Light from the upper left, softly through the cloth as well.
  vec3 sun = normalize(vec3(-.62, -.5, .62));
  float lit = dot(n, sun) / .62;
  float shade = lit < 1. ? mix(.5, 1., smoothstep(-.5, 1., lit)) : 1. + .22 * (lit - 1.);
  shade *= .94 + .06 * smoothstep(0., .08, vOff);
  vec3 seen = dye * shade * mix(vec3(1.02, .93, 1.05), vec3(1.), smoothstep(.5, 1., shade)) * 1.04;
  seen *= .985 + .03 * sin(vOn.x * 2600.) * sin(vOn.y * 2600.) * smoothstep(900., 1500., uPlace.z);
  seen *= mix(1., .80, uNight);
  colour = vec4(pow(clamp(seen, 0., 1.), vec3(1. / 2.2)), 1.);
}`;

// The line and the pegs, as flat strips. aAt holds the place, aOn where on the strip, aKind 0 for the line and 1 for a peg.
const TRIM_VERT = `${HEAD}
layout(location = 0) in vec3 aAt;
layout(location = 1) in vec2 aOn;
layout(location = 2) in float aKind;
uniform float uShade;
out vec2 vOn;
flat out float vKind;
${LAY}
void main() {
  vOn = aOn;
  vKind = aKind;
  gl_Position = lay(uShade > .5 ? vec3(aAt.xy + aAt.z * vec2(.55, .6), 0.) : aAt);
}`;
const TRIM_FRAG = `${HEAD}
uniform float uShade;
in vec2 vOn;
flat in float vKind;
out vec4 colour;
void main() {
  float round = sqrt(max(0., 1. - vOn.x * vOn.x));
  if (vKind < .5) {
    float twist = .5 + .5 * sin(vOn.y * 700. + vOn.x * 2.2);
    vec3 cord = mix(vec3(.36, .29, .25), vec3(.80, .74, .66), uNight * .8);
    colour = vec4(cord * (.62 + .38 * twist) * (.7 + .3 * round) * (1. - .25 * vOn.x), 1.);
  } else {
    // vOn.y runs from 0 at the head of the peg to 1 at its feet.
    float gap = smoothstep(.10, .16, abs(vOn.x) - .10 * smoothstep(.45, 1., vOn.y));
    float grain = .93 + .07 * sin(vOn.x * 9. + sin(vOn.y * 7.) * 1.5);
    vec3 wood = vec3(.86, .62, .38) * grain * (1.06 - .22 * vOn.x) * mix(.42, 1., gap);
    float wire = smoothstep(.05, .03, abs(vOn.y - .40)) + .7 * smoothstep(.025, .012, abs(vOn.y - .49));
    wood = mix(wood, vec3(.62, .63, .66) * (1.15 - .4 * abs(vOn.x + .3)), min(wire, 1.));
    wood *= 1. - .25 * smoothstep(.9, 1., vOn.y);
    colour = vec4(wood * mix(1., .82, uNight), 1.);
  }
  if (uShade > .5) colour = vec4(1.);
}`;

const WALL_VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
// The wall itself is the page's own colour. This adds the shadow, and the faint unevenness of plaster.
const WALL_FRAG = `${HEAD}
uniform sampler2D uShadow;
out vec4 colour;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), u.x), u.y);
}
void main() {
  vec2 at = gl_FragCoord.xy / uPage;
  vec2 unit = uPlace.z / uPage;
  float dark = 0., sum = 0.;
  for (int y = -3; y <= 3; y++)
    for (int x = -3; x <= 3; x++) {
      vec2 d = vec2(x, y);
      float w = exp(-dot(d, d) * .16);
      dark += texture(uShadow, at + d * unit / 230.).r * w;
      sum += w;
    }
  vec2 p = gl_FragCoord.xy / uPlace.z;
  float rough = noise(p * 5.) * .5 + noise(p * 14.) * .25 + noise(p * 60.) * .15 + noise(gl_FragCoord.xy * .8) * .3;
  float a = dark / sum * mix(.27, .42, uNight) + (rough - .45) * .035;
  colour = vec4(vec3(.16, .07, .12) * (1. - uNight) * a, max(a, 0.));
}`;

function hangOut(scene: HTMLDivElement) {
  const root = scene.parentElement!.parentElement!;
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .25s ease-out";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const sheets = SHEETS.map(cut);
  const puff: Puff = { x: 0, y: 0, vx: 0, vy: 0 };
  let paint: (() => void) | undefined;
  let picture: ImageBitmap | undefined;
  let night = 0,
    time = 9,
    owed = 0, // time that has passed but is not yet blown through the cloth
    last = 0,
    raf = 0,
    visible = false,
    stopped = false;
  let unit = 1, // how many CSS pixels a unit has
    middle = 0,
    line = 0;

  function step(keep?: number) {
    time += STEP;
    for (const sheet of sheets) blow(sheet, time, puff, keep);
    puff.vx *= 0.93;
    puff.vy *= 0.93;
  }
  // The cloth falls into its folds before it is shown: a few steps at a time while the picture loads, so that the page
  // never has to wait for it, and through thick air, so that it comes to rest sooner.
  const settled = (async () => {
    for (let left = 40; left > 0 && !stopped; ) {
      const until = performance.now() + 5;
      do step(0.85);
      while (--left > 0 && performance.now() < until);
      await new Promise((next) => setTimeout(next));
    }
  })();

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    owed = min(owed + (last ? (now - last) / 1000 : 0), STEP * 2);
    last = now;
    if (owed < STEP * 0.9) return;
    while (owed >= STEP * 0.9) {
      step();
      owed = max(0, owed - STEP);
    }
    paint?.();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (paint && visible && !calm.matches) raf = requestAnimationFrame(loop);
    else paint?.();
  }
  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!W || !H) return;
    unit = min(H * 0.92, max(W / 1.6, H * 0.7));
    middle = W / 2 - DAY * unit * min(1, max(0, (1.45 - W / unit) / 0.6));
    // On a low page the line goes down, and the sheets run off the foot, to leave 380 pixels for a heading, a line or
    // two and a button.
    line = max(H * 0.53 + max(0, H * 0.92 - unit) * 0.12, min(H * 0.79, 380));
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the cloth looks soft on a very large screen.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(4200000 / (W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    paint?.();
  }
  // On a dark wall the light is low and the cord is pale.
  function look() {
    const dot = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!dot) return;
    dot.fillStyle = getComputedStyle(root).backgroundColor;
    dot.fillRect(0, 0, 1, 1);
    const [r, g, b] = dot.getImageData(0, 0, 1, 1).data;
    night = r * 0.3 + g * 0.59 + b * 0.11 < 110 ? 1 : 0;
    paint?.();
  }

  function start() {
    if (stopped || !picture) return;
    const context = canvas.getContext("webgl2", { antialias: true });
    if (!context) return;
    const gl = context;
    const make = (vert: string, frag: string) => {
      const program = gl.createProgram();
      for (const [type, code] of [
        [gl.VERTEX_SHADER, vert],
        [gl.FRAGMENT_SHADER, frag],
      ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, code);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
        throw new Error(gl.getProgramInfoLog(program) ?? "WashDay: shader failed");
      const places = new Map<string, WebGLUniformLocation | null>();
      return {
        program,
        at: (name: string) => {
          if (!places.has(name)) places.set(name, gl.getUniformLocation(program, name));
          return places.get(name)!;
        },
      };
    };
    const cloth = make(CLOTH_VERT, CLOTH_FRAG),
      trim = make(TRIM_VERT, TRIM_FRAG),
      wall = make(WALL_VERT, WALL_FRAG);

    const fill = (place: number, parts: number, data: Float32Array | null, buffer = gl.createBuffer(), stride = 0, offset = 0) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      gl.enableVertexAttribArray(place);
      gl.vertexAttribPointer(place, parts, gl.FLOAT, false, stride, offset);
      return buffer;
    };
    const hung = sheets.map((sheet, i) => {
      const vao = gl.createVertexArray();
      gl.bindVertexArray(vao);
      const at = fill(0, 3, sheet.at),
        facing = fill(1, 3, sheet.facing);
      fill(2, 2, sheet.uv);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sheet.index, gl.STATIC_DRAW);
      const { from, wide } = SHEETS[i];
      return { sheet, vao, at, facing, cut: [(from + 3) / PICTURE_WIDTH, (wide - 6) / PICTURE_WIDTH, sheet.w, sheet.h] as const };
    });
    const trimVao = gl.createVertexArray(),
      trimBuffer = gl.createBuffer();
    gl.bindVertexArray(trimVao);
    fill(0, 3, null, trimBuffer, 24, 0);
    fill(1, 2, null, trimBuffer, 24, 12);
    fill(2, 1, null, trimBuffer, 24, 20);
    const bare = gl.createVertexArray();

    const texture = () => {
      const made = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, made);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      return made;
    };
    const skies = texture();
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    const shadow = texture(),
      shadowFrame = gl.createFramebuffer();
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    let shadowSize = "";

    function strips() {
      const data: number[] = [];
      const strip = (points: [x: number, y: number, z: number, across: number, along: number][], kind: number) => {
        for (let i = 0; i + 3 < points.length; i += 2)
          for (const k of [0, 1, 2, 1, 3, 2]) data.push(...points[i + k], kind);
      };
      const W = scene.clientWidth / unit,
        left = -middle / unit - 0.05;
      const cord: Parameters<typeof strip>[0] = [];
      const thick = max(0.0021, 1.1 / unit);
      for (let i = 0, n = ceil((W + 0.1) / 0.03); i <= n; i++) {
        const x = left + i * 0.03,
          y = rope(x, time);
        cord.push([x, y - thick, LINE_OFF + 0.002, -1, x], [x, y + thick, LINE_OFF + 0.002, 1, x]);
      }
      strip(cord, 0);
      for (const sheet of sheets)
        sheet.heldX.forEach((x, i) => {
          const y = rope(x, time),
            lean = 0.0025 * sin(i * 2.4 + x * 9) + 0.002 * sin(time * 1.3 + x * 8);
          const w = 0.0052;
          strip(
            [
              [x - w + lean, y - 0.018, LINE_OFF + 0.02, -1, 0],
              [x + w + lean, y - 0.018, LINE_OFF + 0.02, 1, 0],
              [x - w - lean, y + 0.026, LINE_OFF + 0.02, -1, 1],
              [x + w - lean, y + 0.026, LINE_OFF + 0.02, 1, 1],
            ],
            1,
          );
        });
      gl.bindBuffer(gl.ARRAY_BUFFER, trimBuffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      return data.length / 6;
    }

    paint = () => {
      const { width: W, height: H } = canvas;
      if (!W || !H || gl.isContextLost()) return;
      const ratio = W / scene.clientWidth;
      const ready = ({ program, at }: typeof cloth, shade: number) => {
        gl.useProgram(program);
        gl.uniform2f(at("uPage"), W, H);
        gl.uniform3f(at("uPlace"), middle * ratio, line * ratio, unit * ratio);
        gl.uniform1f(at("uNight"), night);
        gl.uniform1f(at("uShade"), shade);
      };
      const corners = strips();
      for (const { sheet, at, facing } of hung) {
        gl.bindBuffer(gl.ARRAY_BUFFER, at);
        gl.bufferData(gl.ARRAY_BUFFER, sheet.at, gl.DYNAMIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, facing);
        gl.bufferData(gl.ARRAY_BUFFER, sheet.facing, gl.DYNAMIC_DRAW);
      }
      const hang = (shade: number) => {
        ready(cloth, shade);
        gl.bindTexture(gl.TEXTURE_2D, skies);
        for (const { sheet, vao, cut } of hung) {
          gl.uniform4f(cloth.at("uCut"), ...cut);
          gl.bindVertexArray(vao);
          gl.drawElements(gl.TRIANGLES, sheet.index.length, gl.UNSIGNED_SHORT, 0);
        }
        ready(trim, shade);
        gl.bindVertexArray(trimVao);
        gl.drawArrays(gl.TRIANGLES, 0, corners);
      };

      // The shadow first, small, to be softened when it is laid on the wall.
      const sw = ceil((W / ratio / unit) * 230),
        sh = ceil((H / ratio / unit) * 230);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFrame);
      if (shadowSize !== `${sw} ${sh}`) {
        shadowSize = `${sw} ${sh}`;
        gl.bindTexture(gl.TEXTURE_2D, shadow);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, sw, sh, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadow, 0);
      }
      gl.viewport(0, 0, sw, sh);
      gl.disable(gl.DEPTH_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      hang(1);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, W, H);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      ready(wall, 0);
      gl.bindTexture(gl.TEXTURE_2D, shadow);
      gl.bindVertexArray(bare);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.DEPTH_TEST);
      hang(0);
    };
    scene.append(canvas);
    size();
    look();
    play();
    requestAnimationFrame(() => (canvas.style.opacity = "1"));
  }

  const events = new AbortController();
  const { signal } = events;
  // A quick hand past the washing stirs it, the way it would if you walked by.
  let hand: { x: number; y: number; t: number } | undefined;
  root.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || calm.matches) return;
      const box = scene.getBoundingClientRect();
      const x = (event.clientX - box.left - middle) / unit,
        y = (event.clientY - box.top - line) / unit;
      const passed = hand ? (event.timeStamp - hand.t) / 1000 : 0;
      if (hand && passed > 0 && passed < 0.1) {
        const most = (v: number) => max(-2, min(2, v));
        puff.vx += (most((x - hand.x) / passed) - puff.vx) * 0.3;
        puff.vy += (most((y - hand.y) / passed) * 0.6 - puff.vy) * 0.3;
      }
      puff.x = x;
      puff.y = y;
      hand = { x, y, t: event.timeStamp };
    },
    { signal, passive: true },
  );
  calm.addEventListener("change", play, { signal });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", look, { signal });
  // A page that fades between its themes has the wall's real colour only at the end.
  root.addEventListener("transitionend", (event) => event.target === root && look(), { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      paint = undefined;
      play();
    },
    { signal },
  );
  canvas.addEventListener("webglcontextrestored", start, { signal });
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(look);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  const resized = new ResizeObserver(size);
  resized.observe(scene);
  // As a bitmap, the picture is unpacked away from the page's own thread.
  const loaded = fetch(PICTURE, { signal })
    .then((answer) => (answer.ok ? answer.blob() : Promise.reject(new Error(`WashDay: no picture at ${PICTURE}`))))
    .then((file) => createImageBitmap(file));
  Promise.all([loaded, settled]).then(
    ([bitmap]) => {
      picture = bitmap;
      start();
    },
    (error) => signal.aborted || console.error(error),
  );

  const stop = () => {
    stopped = true;
    paint = undefined;
    cancelAnimationFrame(raf);
    events.abort();
    picture?.close();
    theme.disconnect();
    seen.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
  return { look, stop };
}
