"use client";

import { useEffect, useRef, type CSSProperties } from "react";

const { abs, ceil, cos, exp, floor, max, min, PI, random, round, sin } = Math;

// A lavender field with `text` standing behind it: sun, hills and butterflies on the light theme,
// the moon, stars and fireflies on the dark one. --field is the height of the field.
export function LavenderField({ text }: { text: string }) {
  const front = useRef<HTMLDivElement>(null);
  const word = useRef<HTMLDivElement>(null);
  useEffect(() => mountField(front.current!), []);
  useEffect(() => raiseWord(word.current!), [text]);

  return (
    <div
      aria-hidden="true"
      className="relative -mt-[max(9cqw,2.5rem)] h-[calc(var(--field)*.86_+_max(31cqw,13rem))] overflow-hidden select-none [--field:max(25cqw,14rem)]"
    >
      <div className="absolute inset-0 bg-[linear-gradient(light-dark(#fcfcfd,#09090a),light-dark(#fcfcfd,#09090a)_8%,light-dark(#d6e5fd,#110e28)_32%,light-dark(#a4c3f8,#1e1950)_50%,light-dark(#b5a8f0,#3a2c86)_64%,light-dark(#f7bfc4,#6a4bb0)_76%)]" />
      <svg className="absolute inset-0 hidden size-full fill-white dark:block">
        {stars.map(({ x, y, r, o }, i) => (
          <circle key={i} cx={`${x}%`} cy={`${y}%`} r={r} opacity={o} />
        ))}
      </svg>
      {/* The sun, or the moon. */}
      <div className="absolute bottom-[calc(var(--field)*.86_+_max(15.5cqw,5.75rem))] left-[43%] size-[clamp(2.25rem,4.4cqw,4.5rem)] rounded-full bg-[radial-gradient(circle_at_38%_34%,light-dark(#fff,#fffdf4),light-dark(#fff8e6,#dcd6f5)_70%)] shadow-[0_0_2.5rem_.6rem_light-dark(#fff6dccc,#b9a8ff55),0_0_7rem_2rem_light-dark(#ffeec299,#7d68e833)]" />
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-[calc(var(--field)*.6)] h-[calc(var(--field)*.62)] w-full">
        {ridges.map((d, i) => (
          <path key={i} d={d} className={ridgeColours[i]} />
        ))}
      </svg>
      <div
        ref={word}
        className="absolute bottom-[calc(var(--field)*.86-.27em)] left-1/2 flex -translate-x-1/2 text-[length:min(90cqw/var(--wide),27cqw)] leading-none font-bold tracking-[-0.045em] whitespace-pre"
        // A guess at the width in ems, until it is measured.
        style={{ "--wide": text.length * 0.55 } as CSSProperties}
      >
        {[...text].map((letter, i) => (
          <span
            key={i}
            // Lit from above, and at night in the violet of the field at the foot. The padding keeps the tight spacing from cutting it off.
            className="-mr-[.08em] block bg-[linear-gradient(light-dark(#fff,#fbf9ff)_30%,light-dark(#f6efff,#7a66d8)_92%)] bg-clip-text pr-[.08em] text-transparent"
          >
            {letter}
          </span>
        ))}
      </div>
      <div ref={front} className="pointer-events-none absolute inset-0">
        {/* Stands in until the field is drawn, and stays where there is no WebGL 2. */}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-(--field) w-full">
          <path d="M0 18C30 8 70 10 100 20V100H0Z" className="fill-[light-dark(#8468cf,#2a2160)]" />
        </svg>
      </div>
    </div>
  );
}

// The same on the server and in the browser, so not random().
const dice = (n: number) => {
  const x = sin(n * 127.1 + 11.7) * 43758.5453;
  return round((x - floor(x)) * 1000) / 1000;
};
const stars = Array.from({ length: 80 }, (_, i) => ({
  x: round(dice(i) * 1000) / 10,
  // Fewer towards the light at the horizon.
  y: round(90 + dice(i + 200) ** 1.3 * 500) / 10,
  r: round(4 + dice(i + 400) ** 5 * 10) / 10,
  o: round(25 + dice(i + 600) * 70) / 100,
}));
const ridgeColours = [
  "fill-[light-dark(#c3b0ea,#43359a)]",
  "fill-[light-dark(#a995e2,#33287c)]",
  "fill-[light-dark(#8f7dd3,#261d60)]",
];
const ridges = [0, 1, 2].map((n) => {
  const points = Array.from({ length: 81 }, (_, i) => {
    const x = i / 80;
    const y = 22 + n * 17 - 15 * sin(x * (5 + n * 2.3) + n * 2.4 + 0.6) - 7 * sin(x * (13 + n * 4) + n) - 2 * sin(x * 37 + n * 5);
    return `${x * 1000} ${y.toFixed(1)}`;
  });
  return `M0 100L${points.join("L")}L1000 100Z`;
});

const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Fits the name to the page, and brings it up out of the field, letter by letter, when it is first seen.
function raiseWord(word: HTMLDivElement) {
  let gone = false;
  document.fonts.ready.then(() => {
    if (!gone && word.offsetWidth) word.style.setProperty("--wide", `${word.offsetWidth / parseFloat(getComputedStyle(word).fontSize)}`);
  });
  const rises = isStill()
    ? []
    : [...word.children].map((letter, i) => {
        const rise = letter.animate([{ translate: "0 .95em" }, { translate: "0 0" }], {
          duration: 1300,
          delay: 100 + i * 85,
          easing: "cubic-bezier(.2,1.2,.3,1)",
          fill: "backwards",
        });
        rise.pause();
        return rise;
      });
  const seen = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    rises.forEach((rise) => rise.play());
    seen.disconnect();
  }, { threshold: 0.35 });
  seen.observe(word.parentElement!);
  return () => {
    gone = true;
    seen.disconnect();
    rises.forEach((rise) => rise.cancel());
  };
}

// ---------- The field ----------
// x runs to the right, z away from us and heights go up, all in one unit.

const EYE = 1.25;
const HORIZON = 0.66; // from the bottom of the field, as a share of its height
const LENS = 0.8;
const SPAN = 1.5; // how much of the land fits across, at a distance of 1
const ROW = 0.66; // from one row of lavender to the next

// The rows sway a little on their way to the horizon.
const rowAt = (x: number, z: number) => 0.5 + 0.5 * cos((2 * PI * (x + 0.35 * sin(z * 0.42) + 0.1)) / ROW);
const ground = (x: number, z: number) =>
  1.75 * exp(-(((z - 9.5) / 4) ** 2)) + 0.045 * x * exp(-(((z - 8) / 5) ** 2)) * sin(x * 0.5 + 0.8) + 0.16 * sin(z * 0.9 + x * 0.3) * min(1, z / 5);
const smooth = (from: number, to: number, value: number) => {
  const t = max(0, min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
const mix = (a: number[], b: number[], t: number) => a.map((from, i) => from + (b[i] - from) * t);

const FIELDS = 9; // numbers for each stalk: x, y, size, lean, red, green, blue, one dice throw (under 0 for grass), haze
const COLUMN = 3; // pixels between stalks

// Plants the stalks where they show, evenly over the picture. In CSS pixels, y up, and given from the back to the front.
function plant(width: number, high: number) {
  const columns = ceil(width / COLUMN) + 5;
  const tops = new Float32Array(columns).fill(-60);
  const stalks: number[] = [];
  const span = SPAN * min(1, 0.3 + (0.7 * width) / high / 3);
  for (let z = 1.1; z < 11; z *= 1.007) {
    const size = max(6, min(52, 74 / z)) * min(1, 0.5 + high / 700);
    for (let c = 0; c < columns; c++) {
      const px = (c - 2 + random()) * COLUMN;
      const x = (px / width - 0.5) * z * span;
      const row = rowAt(x, z);
      const lavender = row > 0.26 + random() * 0.14;
      const py = (HORIZON + (LENS * (ground(x, z) + 0.17 * smooth(0.2, 0.9, row) - EYE)) / z) * high;
      if (py < tops[c] + size * 0.13 + 0.7) continue; // hidden, or too close to the last one
      tops[c] = py;
      const haze = smooth(3, 11, z) * 0.6;
      // The sides of a row are in its own shade.
      const lit = max(0, min(1, smooth(0.25, 1, row) * 0.75 + (random() - 0.5) * 0.6 + 0.12));
      const colour = lavender
        ? lit < 0.5 ? mix([70, 42, 146], [128, 92, 212], lit * 2) : mix([128, 92, 212], [204, 172, 255], lit * 2 - 1)
        : mix([62, 92, 62], [150, 168, 96], random());
      stalks.push(px, py - size * 0.3, size * (lavender ? 0.75 + 0.5 * random() : 0.5), (random() - 0.5) * 0.7, ...colour, lavender ? random() : -random() - 0.01, haze);
    }
  }
  const sorted = new Float32Array(stalks.length);
  for (let i = 0; i < stalks.length; i += FIELDS)
    for (let k = 0; k < FIELDS; k++) sorted[stalks.length - FIELDS - i + k] = stalks[i + k];
  const outline = new Float32Array(columns * 4);
  tops.forEach((top, c) => outline.set([(c - 1.5) * COLUMN, top, (c - 1.5) * COLUMN, -60], c * 4));
  return { stalks: sorted, outline };
}

// ---------- Drawing ----------

const FLIES = 30;
const LIGHTS = 8; // of the fireflies, how many light the stalks around them
const BUTTERFLIES = 7;

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uSize; // of the picture, in CSS pixels
uniform float uTime, uRatio, uNight;
vec4 place(vec2 p) { return vec4(p / uSize * 2. - 1., 0., 1.); }
`;

const STALK = `${HEAD}
layout(location = 0) in vec4 aStalk; // x, y, size, lean
layout(location = 1) in vec4 aTint; // colour, and one dice throw
layout(location = 2) in float aHaze;
uniform vec4 uHand; // where the cursor is, and how fast it brushes past
uniform vec3 uFly[${LIGHTS}]; // x, y, glow
out vec3 vTint;
void main() {
  bool flower = aTint.a >= 0.;
  int n = gl_VertexID >> 1;
  float side = float(gl_VertexID & 1) * 2. - 1.;
  // A thin stem, then a spike of flowers.
  float t = n == 0 ? 0. : n == 1 ? .4 : n == 2 ? .52 : n == 3 ? .8 : 1.;
  float broad = n < 2 ? .022 : n == 2 ? .085 : n == 3 ? .07 : 0.;
  if (!flower) broad = .06 * (1. - t);
  vec2 root = aStalk.xy;
  float gust = .5 + .35 * sin(root.x * .0056 + root.y * .013 - uTime * 1.05 + 1.3 * sin(root.y * .02 + uTime * .2)) + .15 * sin(root.x * .021 - root.y * .016 - uTime * 2.1);
  vec2 off = (root - uHand.xy) / vec2(130., 90.);
  float brushed = exp(-dot(off, off)) * uHand.z;
  float bend = aStalk.w + (gust - .35) * .5 + .05 * sin(uTime * 2.6 + aTint.a * 40.) + brushed;
  bend = clamp(bend, -1.25, 1.25);
  vec2 at = root + vec2(side * (.35 + aStalk.z * broad) * step(t, .99) + aStalk.z * bend * t * t, aStalk.z * t * (1. - .3 * bend * bend * t));
  gl_Position = place(at);

  vec3 c = aTint.rgb / 255.;
  if (flower && n < 2) c = vec3(.24, .36, .27);
  c *= .55 + .55 * t;
  // Sunlight wanders over the field between the shadows of clouds.
  vec2 p = vec2(root.x * .0036 - uTime * .06, root.y * .01);
  float sun = smoothstep(-.6, .8, sin(p.x + 1.4 * sin(p.y + p.x * .6)) + .5 * sin(p.x * 2.3 - p.y * 1.7 + 2.));
  vec3 day = mix(c * mix(vec3(.74, .72, .9), vec3(1.16, 1.06, 1.04), sun), vec3(.80, .70, .93), aHaze);
  vec3 night = c * vec3(.20, .19, .40) + vec3(.20, .19, .42) * t * t * (.25 + .75 * fract(abs(aTint.a) * 7.)) * (.35 + .65 * gust);
  night = mix(night, vec3(.27, .20, .50), aHaze);
  if (uNight > .5) for (int i = 0; i < ${LIGHTS}; i++) {
    vec2 to = (at - uFly[i].xy) / vec2(62., 44.);
    night += vec3(.95, .62, .14) * uFly[i].z * exp(-dot(to, to)) * (.25 + .6 * t);
  }
  vTint = mix(day, night, uNight);
}`;

// The dark earth between the stalks.
const EARTH = `${HEAD}
layout(location = 0) in vec4 aStalk;
out vec3 vTint;
void main() {
  gl_Position = place(aStalk.xy);
  vTint = mix(vec3(.25, .19, .42), vec3(.05, .04, .13), uNight);
}`;

const PLAIN = `#version 300 es
precision mediump float;
in vec3 vTint;
out vec4 colour;
void main() { colour = vec4(vTint, 1.); }`;

const FLY = `${HEAD}
layout(location = 0) in vec4 aFly; // x, y, glow, one dice throw
out vec2 vFly;
void main() {
  gl_Position = place(aFly.xy);
  gl_PointSize = mix(15. + 9. * aFly.w, 30. + 26. * aFly.w, uNight) * uRatio;
  vFly = aFly.zw;
}`;

const GLOW = `#version 300 es
precision highp float;
uniform float uTime, uNight;
in vec2 vFly;
out vec4 colour;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  if (uNight > .5) {
    float d = length(p), core = smoothstep(.13, .05, d), halo = pow(max(0., 1. - d), 2.6) * .55;
    // Mostly light, with little cover, so it adds to what is behind it.
    colour = vec4(vec3(1., .82, .40) * halo + vec3(1., .97, .78) * core, core + halo * .25) * vFly.x;
    return;
  }
  // A butterfly: two pairs of wings that fold and open, turned a little.
  float turn = .5 * sin(uTime * .9 + vFly.y * 20.);
  p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * p;
  float open_ = .28 + .72 * abs(sin(uTime * (7. + 3. * vFly.y) + vFly.y * 30.));
  p.x = abs(p.x) / open_;
  float upper = length((p - vec2(.46, -.30)) * vec2(1., 1.12)) - .42, lower = length((p - vec2(.34, .36)) * vec2(1.1, 1.)) - .30;
  float wing = min(upper, lower), a = smoothstep(.06, -.04, wing);
  vec3 c = mix(vec3(1., .98, .94), vec3(1., .80, .42), step(.5, fract(vFly.y * 9.)));
  c = mix(c, c * vec3(.62, .48, .62), smoothstep(-.14, 0., wing) * .7);
  float body = smoothstep(.05, .0, length(vec2(p.x * open_, max(abs(p.y) - .34, 0.))) - .05);
  c = mix(c, vec3(.25, .18, .32), body);
  a = max(a, body);
  colour = vec4(c * a, a);
}`;

function makePainter(gl: WebGL2RenderingContext) {
  const programs = [[EARTH, PLAIN], [STALK, PLAIN], [FLY, GLOW]].map((sources) => {
    const program = gl.createProgram()!;
    sources.forEach((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) console.error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    const at = Object.fromEntries(["uSize", "uTime", "uRatio", "uNight", "uHand", "uFly"].map((name) => [name, gl.getUniformLocation(program, name)]));
    return { program, at };
  });
  const [outlines, stalks, flies] = [0, 1, 2].map(() => gl.createBuffer());
  let counts = [0, 0];
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  return {
    load(field: ReturnType<typeof plant>) {
      gl.bindBuffer(gl.ARRAY_BUFFER, outlines);
      gl.bufferData(gl.ARRAY_BUFFER, field.outline, gl.STATIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER, stalks);
      gl.bufferData(gl.ARRAY_BUFFER, field.stalks, gl.STATIC_DRAW);
      counts = [field.outline.length / 2, field.stalks.length / FIELDS];
    },
    draw(width: number, high: number, time: number, night: boolean, hand: number[], fly: Float32Array) {
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.clear(gl.COLOR_BUFFER_BIT);
      const start = ({ program, at }: (typeof programs)[number]) => {
        gl.useProgram(program);
        gl.uniform2f(at.uSize, width, high);
        gl.uniform1f(at.uTime, time);
        gl.uniform1f(at.uRatio, gl.canvas.width / width);
        gl.uniform1f(at.uNight, night ? 1 : 0);
      };
      const read = (place: number, size: number, stride: number, from: number, each: number) => {
        gl.enableVertexAttribArray(place);
        gl.vertexAttribPointer(place, size, gl.FLOAT, false, stride * 4, from * 4);
        gl.vertexAttribDivisor(place, each);
      };
      gl.disable(gl.BLEND);
      gl.disableVertexAttribArray(1);
      gl.disableVertexAttribArray(2);
      start(programs[0]);
      gl.bindBuffer(gl.ARRAY_BUFFER, outlines);
      read(0, 2, 2, 0, 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, counts[0]);

      start(programs[1]);
      gl.uniform4f(programs[1].at.uHand, hand[0], hand[1], hand[2], 0);
      const lights = new Float32Array(LIGHTS * 3);
      // Closer together on a narrow page, so dimmer.
      for (let i = 0; i < LIGHTS; i++) lights.set([fly[i * 4], fly[i * 4 + 1], fly[i * 4 + 2] * min(1, 0.2 + width / 1600)], i * 3);
      gl.uniform3fv(programs[1].at.uFly, lights);
      gl.bindBuffer(gl.ARRAY_BUFFER, stalks);
      read(0, 4, FIELDS, 0, 1);
      read(1, 4, FIELDS, 4, 1);
      read(2, 1, FIELDS, 8, 1);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 9, counts[1]);

      gl.enable(gl.BLEND);
      gl.disableVertexAttribArray(1);
      gl.disableVertexAttribArray(2);
      start(programs[2]);
      gl.bindBuffer(gl.ARRAY_BUFFER, flies);
      gl.bufferData(gl.ARRAY_BUFFER, fly, gl.DYNAMIC_DRAW);
      read(0, 4, 4, 0, 0);
      gl.drawArrays(gl.POINTS, 0, night ? FLIES : BUTTERFLIES);
    },
  };
}

function mountField(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  const gl = canvas.getContext("webgl2", { antialias: true, powerPreference: "low-power" });
  if (!gl) return; // the plain field stays
  const stand = scene.firstElementChild as SVGElement;
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;visibility:hidden";
  scene.append(canvas);

  const still = isStill();
  const isNight = () => document.documentElement.dataset.theme !== "light";
  let paint: ReturnType<typeof makePainter> | null = null;
  let width = 0;
  let high = 0;
  let deep = 0; // the height of the field
  let time = 20;
  let last = 0;
  let raf = 0;
  let visible = false;
  const hand = [0, 0, 0];
  let push = 0;
  const fly = new Float32Array(FLIES * 4);
  // Each wanders round a home of its own, and is swept along when the cursor brushes past.
  const flies = Array.from({ length: FLIES }, (_, i) => ({ home: [(i % LIGHTS + 0.15 + random() * 0.7) / LIGHTS, 0.18 + random() * 0.75], at: random() * 100, pace: 0.6 + random() * 0.6, x: 0, y: 0 }));

  const draw = () => {
    if (!paint || !width) return;
    flies.forEach(({ home, at, pace, x, y }, i) => {
      const t = time * pace + at;
      fly.set([
        home[0] * width + x + 70 * sin(t * 0.31) + 34 * sin(t * 0.83 + at),
        home[1] * deep + y + 34 * sin(t * 0.47 + 2) + 12 * sin(t * 1.3),
        // Fireflies glow and fade, each at its own time.
        smooth(-0.35, 0.7, sin(t * 0.9)),
        (at % 1),
      ], i * 4);
    });
    paint.draw(width, high, time, isNight(), hand, fly);
  };
  const loop = (now: number) => {
    raf = requestAnimationFrame(loop);
    const step = min(0.05, (now - last) / 1000);
    last = now;
    time += step;
    push *= exp(-step * 5);
    hand[2] += (push - hand[2]) * min(1, step * 9);
    flies.forEach((one, n) => {
      const i = n * 4;
      const near = exp(-(((fly[i] - hand[0]) / 120) ** 2) - ((fly[i + 1] - hand[1]) / 100) ** 2);
      one.x += (near * push * 420 - one.x * 0.7) * step;
      one.y += (near * abs(push) * 260 - one.y * 0.7) * step;
    });
    draw();
  };
  const play = () => {
    cancelAnimationFrame(raf);
    last = performance.now();
    if (visible && !still && paint) raf = requestAnimationFrame(loop);
  };
  const build = () => {
    if (!paint || !scene.clientWidth) return;
    width = scene.clientWidth;
    high = scene.clientHeight;
    deep = stand.clientHeight;
    const ratio = min(devicePixelRatio || 1, 1.5);
    canvas.width = round(width * ratio);
    canvas.height = round(high * ratio);
    paint.load(plant(width, deep));
    draw();
    canvas.style.visibility = "visible";
    stand.style.visibility = "hidden";
  };

  const events = new AbortController();
  const { signal } = events;
  // Set up just before it is scrolled to.
  const near = new IntersectionObserver(([{ isIntersecting }]) => {
    if (!isIntersecting) return;
    near.disconnect();
    paint = makePainter(gl);
    build();
    resized.observe(scene);
    play();
  }, { rootMargin: "600px" });
  // Planting takes a moment, so it waits until the page has stopped changing size.
  let wait = 0;
  const resized = new ResizeObserver(() => {
    clearTimeout(wait);
    if (scene.clientWidth !== width || scene.clientHeight !== high) wait = window.setTimeout(build, 150);
  });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  near.observe(scene);
  seen.observe(scene);
  const theme = new MutationObserver(draw);
  theme.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  let from = 0;
  if (!still)
    scene.parentElement!.addEventListener("pointermove", (event) => {
      const box = scene.getBoundingClientRect();
      const x = event.clientX - box.left;
      push = max(-1.1, min(1.1, push + (from ? x - from : 0) * 0.012));
      from = x;
      hand[0] = x;
      hand[1] = box.bottom - event.clientY;
    }, { signal });
  scene.parentElement!.addEventListener("pointerleave", () => { from = 0; }, { signal });
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    paint = null;
    canvas.style.visibility = "hidden";
    stand.style.visibility = "visible";
    play();
  }, { signal });
  canvas.addEventListener("webglcontextrestored", () => {
    paint = makePainter(gl);
    build();
    play();
  }, { signal });

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(wait);
    events.abort();
    near.disconnect();
    seen.disconnect();
    resized.disconnect();
    theme.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
    stand.style.visibility = "visible";
  };
}
