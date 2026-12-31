"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

export type FooterColumn = { title: string; links: { label: string; href: string }[] };
export type FooterSocial = { label: string; href: string; d: string; fill?: boolean };

// A footer that ends in open country: your links at the top fade into a summer sky, and your name stands
// behind a green hill, in letters as wide as the page. Every blade of grass is drawn, and bends in the wind.
export function HillsideFooter({
  brand,
  logo,
  tagline,
  columns,
  socials = [],
  note,
  className = "",
}: {
  brand: string;
  logo?: ReactNode;
  tagline?: string;
  columns: FooterColumn[];
  socials?: FooterSocial[];
  note?: string;
  className?: string;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountHills(sceneRef.current!), []);
  useEffect(() => raiseWord(wordRef.current!), [brand]);

  const link = "rounded-sm outline-offset-4 transition-colors hover:text-[#1c2620] focus-visible:outline-2 focus-visible:outline-[#2f7a3a]";

  return (
    <footer className={`@container relative isolate flex w-full flex-col overflow-hidden bg-[#f2f2ef] text-[#1c2620] ${className}`}>
      <div className="relative z-10 mx-auto flex w-full max-w-[96rem] flex-col gap-12 px-6 pt-12 @4xl:flex-row @4xl:justify-between @4xl:px-[4cqw] @4xl:pt-16">
        <div className="max-w-72">
          <p className="flex items-center gap-2.5 text-2xl font-medium tracking-tight">
            {logo}
            {brand}
          </p>
          {tagline && <p className="mt-4 text-sm leading-relaxed text-pretty text-[#3d4842]">{tagline}</p>}
          {socials.length > 0 && (
            <ul className="mt-6 -ml-2.5 flex flex-wrap">
              {socials.map(({ label, href, d, fill }) => (
                <li key={label}>
                  <a href={href} aria-label={label} className={`grid size-10 place-items-center text-[#3d4842] ${link}`}>
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="size-[1.125rem]"
                      {...(fill
                        ? { fill: "currentColor" }
                        : { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" })}
                    >
                      <path d={d} />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-10 gap-y-10 @xl:flex @xl:flex-wrap @xl:gap-x-[clamp(2.5rem,6cqw,6.5rem)]">
            {columns.map(({ title, links }) => (
              <div key={title}>
                <h2 className="text-sm font-medium">{title}</h2>
                <ul className="mt-3 text-sm text-[#56615b]">
                  {links.map(({ label, href }) => (
                    <li key={label}>
                      <a href={href} className={`inline-block py-1.5 ${link}`}>
                        {label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          {note && <p className="mt-9 text-sm text-[#3d4842]">{note}</p>}
        </div>
      </div>

      {/* --hills is the height of the hills. The rest of the scene is measured from it. */}
      <div
        aria-hidden="true"
        className="relative mt-auto h-[calc(var(--hills)*.8+20cqw)] shrink-0 [--hills:max(23cqw,13rem)] select-none"
      >
        <div className="pointer-events-none absolute inset-x-0 bottom-0 -z-10 h-[max(130%,26rem)] bg-[linear-gradient(#f2f2ef00,#b9e2f5_26%,#74c4ee_46%,#84cdf1_62%,#b4e1f6_80%)]" />
        <div ref={sceneRef} className="pointer-events-none absolute inset-0">
          {/* Stands in until the grass is drawn, and stays where there is no WebGL 2. */}
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 z-20 h-(--hills) w-full">
            <path d="M0 27C12 33 24 38 36 33S52 19 60 21 84 31 100 35V100H0Z" fill="#4d8a34" />
          </svg>
        </div>
        <div
          ref={wordRef}
          className="absolute bottom-[calc(var(--hills)*.79-.3em)] left-1/2 z-10 flex -translate-x-1/2 text-[length:min(88cqw/var(--wide),27cqw)] leading-none font-semibold tracking-[-0.045em] whitespace-pre text-white"
          // A guess at the width in ems, until it is measured.
          style={{ "--wide": brand.length * 0.57 } as CSSProperties}
        >
          {[...brand].map((letter, i) => (
            <span key={i} className="group">
              <span className="block transition-[translate] duration-500 ease-[cubic-bezier(.3,1.7,.5,1)] group-hover:-translate-y-[.07em] motion-reduce:transition-none">
                {letter}
              </span>
            </span>
          ))}
        </div>
      </div>
    </footer>
  );
}

const { ceil, exp, floor, hypot, max, min, random, round } = Math;
const isStill = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// Fits the name to the page, and brings it up from behind the hill, letter by letter, when it is first seen.
function raiseWord(word: HTMLDivElement) {
  let gone = false;
  document.fonts.ready.then(() => {
    if (!gone) word.style.setProperty("--wide", `${word.offsetWidth / parseFloat(getComputedStyle(word).fontSize)}`);
  });
  const rises = isStill()
    ? []
    : [...word.children].map((letter, i) => {
        const rise = letter.firstElementChild!.animate([{ translate: "0 .85em" }, { translate: "0 0" }], {
          duration: 1100,
          delay: 150 + i * 80,
          easing: "cubic-bezier(.2,1.25,.35,1)",
          fill: "backwards",
        });
        rise.pause();
        return rise;
      });
  const seen = new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) return;
      rises.forEach((rise) => rise.play());
      seen.disconnect();
    },
    { threshold: 0.2 },
  );
  seen.observe(word.parentElement!);
  return () => {
    gone = true;
    seen.disconnect();
    rises.forEach((rise) => rise.cancel());
  };
}

// ---------- The land ----------
// x runs to the right, z away from us and heights go up, all in one unit. Our eyes are at EYE.

const EYE = 1.2;
const HORIZON = 0.62; // from the bottom of the picture, as a share of its height
const LENS = 0.78;
const SPAN = 1.5; // how much of the land fits across, at a distance of 1

type Land = { from: number; to: number; haze: number; height: (x: number, z: number) => number };

const bump = (x: number, z: number, atX: number, atZ: number, wide: number, deep: number) =>
  exp(-(((x - atX) / wide) ** 2) - ((z - atZ) / deep) ** 2);

const HILLS: Land = {
  from: 1.15,
  to: 11,
  haze: 0,
  height: (x, z) =>
    // The long hill the name stands behind: high at the left, a dip, and its top right of the middle.
    2.05 * exp(-(((z - 8.6) / 3.4) ** 2)) +
    1.15 * bump(x, z, -6.6, 8, 3.1, 3) +
    1.25 * bump(x, z, 1.1, 8, 2.9, 3.2) +
    0.35 * bump(x, z, 6.5, 7.4, 2.2, 2.4) +
    // Folds that run down to the hollow.
    0.5 * bump(x, z, -1.2, 5, 1.1, 1.7) -
    0.35 * bump(x, z, 2.1, 4.6, 1, 1.6) +
    0.55 * bump(x, z, 3.4, 4.2, 1, 1.3) +
    // The rise at our feet.
    0.62 * bump(x, z, -0.25, 2.2, 1.25, 0.55),
};

const FAR_HILLS: Land = {
  from: 11,
  to: 16,
  haze: 0.3,
  height: (x, z) => 4.7 * bump(x, z, -6.6, 14, 3.4, 3) + 4.3 * bump(x, z, 8.8, 14, 3.2, 3),
};

// Smooth random numbers from 0 to 1.
const dice = Float32Array.from({ length: 4096 }, () => random());
function noise(x: number, y: number) {
  const X = floor(x),
    Y = floor(y);
  let u = x - X,
    v = y - Y;
  u *= u * (3 - 2 * u);
  v *= v * (3 - 2 * v);
  const at = (i: number, j: number) => dice[((i & 63) << 6) | (j & 63)];
  const low = at(X, Y) + (at(X + 1, Y) - at(X, Y)) * u,
    high = at(X, Y + 1) + (at(X + 1, Y + 1) - at(X, Y + 1)) * u;
  return low + (high - low) * v;
}
const mix = (a: number[], b: number[], t: number) => a.map((from, i) => from + (b[i] - from) * t);
const clamp = (value: number) => max(0, min(1, value));

const FIELDS = 8; // numbers for each blade: x, y, size, lean, red, green, blue, and one dice throw
const COLUMN = 3; // pixels between blades

// Sows the blades where they show, evenly over the picture, so far hills cost no more than near ones. All in
// CSS pixels, y up. Gives them from the back to the front, with the outline of the land.
function sow({ from, to, haze, height }: Land, width: number, high: number) {
  const columns = ceil(width / COLUMN) + 5;
  const tops = new Float32Array(columns).fill(-40);
  const blades: number[] = [],
    flowers: number[] = [];
  // A narrow page shows less of the land, or its hills would be spikes.
  const span = SPAN * min(1, 0.3 + (0.7 * width) / high / 3);
  for (let z = from; z < to; z *= 1.006) {
    const size = max(5, min(30, 44 / z)) * min(1, 0.55 + high / 700),
      gap = size * 0.16 + 0.7;
    for (let c = 0; c < columns; c++) {
      const px = (c - 2 + random()) * COLUMN,
        x = (px / width - 0.5) * z * span,
        h = height(x, z),
        py = (HORIZON + (LENS * (h - EYE)) / z) * high;
      if (py < tops[c] + gap) continue; // hidden, or too close to the last one
      tops[c] = py;
      // How the ground faces the sun, which stands high on the left behind us.
      const nx = (height(x - 0.05, z) - height(x + 0.05, z)) * 10,
        nz = (height(x, z - 0.05) - height(x, z + 0.05)) * 10;
      const facing = (-0.62 * nx + 0.66 - 0.4 * nz) / hypot(nx, 1, nz);
      const patch = noise(x * 1.6 + 9, z * 1.6) * 0.6 + noise(x * 5, z * 5) * 0.4;
      const lit = clamp((facing - 0.12) * 1.15 + (patch - 0.5) * 0.45 + (random() - 0.5) * 0.24);
      let colour = lit < 0.5 ? mix([13, 62, 38], [66, 128, 40], lit * 2) : mix([66, 128, 40], [172, 204, 76], lit * 2 - 1);
      colour = mix(colour, [176, 216, 206], haze + 0.012 * z);
      blades.push(px, py - size * 0.35, size * (0.75 + 0.5 * random()), (random() - 0.42) * 0.9, ...colour, random());
      // Daisies grow in drifts, on the near side only.
      if (z < 7 && noise(x * 1.1 + 30, z * 1.3) > 0.66 && random() < 0.02)
        flowers.push(px, py - size * 0.35, size, (random() - 0.5) * 0.4, 0, 0, 0, random());
    }
  }
  const sorted = new Float32Array(blades.length);
  for (let i = 0; i < blades.length; i += FIELDS)
    for (let k = 0; k < FIELDS; k++) sorted[blades.length - FIELDS - i + k] = blades[i + k];
  const outline = new Float32Array(columns * 4);
  tops.forEach((top, c) => outline.set([(c - 1.5) * COLUMN, top, (c - 1.5) * COLUMN, -40], c * 4));
  return { blades: sorted, flowers: new Float32Array(flowers), outline };
}
type Field = ReturnType<typeof sow>;

// ---------- Drawing ----------

const HEAD = `#version 300 es
precision highp float;
uniform vec2 uSize; // of the picture, in CSS pixels
uniform float uTime, uRatio;
`;

const WIND = `${HEAD}
layout(location = 0) in vec4 aBlade; // x, y, size, lean
layout(location = 1) in vec4 aTint; // colour, and one dice throw
out vec3 vTint;
// Gusts cross the hill from the left, a long one with short ones on it.
float gust(vec2 p) {
  float long_ = sin(p.x * .0062 + p.y * .012 - uTime * 1.15 + sin(p.y * .021 + uTime * .2) * 1.3);
  return .5 + .35 * long_ + .15 * sin(p.x * .023 - p.y * .017 - uTime * 2.3);
}
// The shadows of the clouds pass more slowly.
float shade(vec2 p) {
  p = vec2(p.x * .0042 - uTime * .07, p.y * .011);
  return smoothstep(-.5, .75, sin(p.x + 1.4 * sin(p.y + p.x * .6)) + .5 * sin(p.x * 2.3 - p.y * 1.7 + 2.));
}
vec4 place(vec2 p) { return vec4(p / uSize * 2. - 1., 0., 1.); }
`;

const BLADE = `${WIND}
void main() {
  float t = gl_VertexID == 4 ? 1. : float(gl_VertexID >> 1) * .55, side = float(gl_VertexID & 1) * 2. - 1.;
  float blow = gust(aBlade.xy), bend = aBlade.w + blow * .6 + .07 * sin(uTime * 3. + aTint.a * 40.);
  float wide = (.5 + aBlade.z * .055) * (1. - t);
  gl_Position = place(aBlade.xy + vec2(side * wide + aBlade.z * bend * t * t, aBlade.z * t * (1. - .28 * bend * bend * t)));
  vTint = aTint.rgb / 255. * (.6 + .5 * t + .2 * t * (blow - .5)) * mix(vec3(.62, .72, .8), vec3(1.04), shade(aBlade.xy));
}`;

const FLOWER = `${WIND}
void main() {
  float bend = aBlade.w + gust(aBlade.xy) * .5;
  gl_Position = place(aBlade.xy + aBlade.z * vec2(bend, 1.05));
  gl_PointSize = max(2.5, aBlade.z * .36) * uRatio;
  vTint = mix(vec3(.72, .8, .9), vec3(1.), shade(aBlade.xy));
}`;

// The dark ground between the blades.
const GROUND = `${WIND}
void main() {
  gl_Position = place(aBlade.xy);
  vTint = vec3(.12, .3, .13);
}`;

const PLAIN = `#version 300 es
precision mediump float;
in vec3 vTint;
out vec4 colour;
void main() { colour = vec4(vTint, 1.); }`;

const PETALS = `#version 300 es
precision mediump float;
in vec3 vTint;
out vec4 colour;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  float d = length(p), petal = .8 + .2 * cos(atan(p.y, p.x) * 8.);
  if (d > petal) discard;
  colour = vec4(vTint * mix(vec3(1., .76, .16), vec3(1.), step(.34, d)), 1.);
}`;

const COVER = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// Clouds, in a picture whose left and right sides meet.
const CLOUDS = `${HEAD}
out vec4 colour;
float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p, float round_) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  float x = mod(i.x + .5, round_), next = mod(i.x + 1.5, round_); // the half keeps rounding off the edge
  return mix(mix(hash(vec2(x, i.y)), hash(vec2(next, i.y)), f.x), mix(hash(vec2(x, i.y + 1.)), hash(vec2(next, i.y + 1.)), f.x), f.y);
}
float puff(vec2 p, float round_) {
  float sum = 0., part = .5;
  for (int i = 0; i < 6; i++) { sum += part * noise(p, round_); p = p * 2. + vec2(0., 17.3); round_ *= 2.; part *= .5; }
  return sum;
}
void main() {
  vec2 p = gl_FragCoord.xy / uSize;
  float cells = max(3., floor(uSize.x / uSize.y * 2.2 + .5));
  vec2 q = vec2(p.x * cells, p.y * 3.4);
  float where = smoothstep(.3, .75, noise(q * vec2(1., .7) + vec2(0., 5.), cells));
  float thick = puff(q, cells) + .24 * where, above = puff(q + vec2(-.08, .16), cells) + .24 * where;
  float a = smoothstep(.56, .88, thick) * smoothstep(1., .62, p.y) * .75;
  vec3 c = mix(vec3(.8, .89, .95), vec3(1.), clamp(.75 + (thick - above) * 3.5, 0., 1.));
  colour = vec4(c * a, a);
}`;

function makePainter(gl: WebGL2RenderingContext) {
  const programs = [
    [GROUND, PLAIN],
    [BLADE, PLAIN],
    [FLOWER, PETALS],
    [COVER, CLOUDS],
  ].map((sources) => {
    const program = gl.createProgram()!;
    sources.forEach((source, i) => {
      const shader = gl.createShader(i ? gl.FRAGMENT_SHADER : gl.VERTEX_SHADER)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    });
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) || "HillsideFooter: shader failed");
    return program;
  });
  const buffers = [0, 1, 2].map(() => gl.createBuffer());
  let counts = [0, 0, 0];

  const start = (program: WebGLProgram, width: number, high: number, time = 0) => {
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.useProgram(program);
    gl.uniform2f(gl.getUniformLocation(program, "uSize"), width, high);
    gl.uniform1f(gl.getUniformLocation(program, "uTime"), time);
    gl.uniform1f(gl.getUniformLocation(program, "uRatio"), gl.canvas.width / width);
  };

  return {
    clouds(width: number, high: number) {
      gl.disableVertexAttribArray(0);
      gl.disableVertexAttribArray(1);
      start(programs[3], width, high);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    load({ outline, blades, flowers }: Field) {
      [outline, blades, flowers].forEach((data, i) => {
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
      });
      counts = [outline.length / 2, blades.length / FIELDS, flowers.length / FIELDS];
    },
    draw(width: number, high: number, time: number) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      programs.slice(0, 3).forEach((program, i) => {
        start(program, width, high, time);
        gl.bindBuffer(gl.ARRAY_BUFFER, buffers[i]);
        gl.enableVertexAttribArray(0);
        gl.vertexAttribPointer(0, i ? 4 : 2, gl.FLOAT, false, i ? FIELDS * 4 : 8, 0);
        gl.vertexAttribDivisor(0, i === 1 ? 1 : 0);
        gl.vertexAttribDivisor(1, i === 1 ? 1 : 0);
        if (i) {
          gl.enableVertexAttribArray(1);
          gl.vertexAttribPointer(1, 4, gl.FLOAT, false, FIELDS * 4, 16);
        } else gl.disableVertexAttribArray(1);
        if (i === 0) gl.drawArrays(gl.TRIANGLE_STRIP, 0, counts[0]);
        else if (i === 1) gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 5, counts[1]);
        else gl.drawArrays(gl.POINTS, 0, counts[2]);
      });
    },
  };
}

function mountHills(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const front = document.createElement("canvas");
  const gl = front.getContext("webgl2", { antialias: true });
  if (!gl) return; // the plain hill stays
  const stand = scene.firstElementChild as SVGElement;
  const [sky, far] = ["canvas", "canvas"].map((tag) => document.createElement(tag) as HTMLCanvasElement);
  sky.style.cssText = "position:absolute;left:0;top:0;width:200%;height:100%";
  far.style.cssText = "position:absolute;left:0;bottom:0;width:100%;height:var(--hills)";
  front.style.cssText = `${far.style.cssText};z-index:20;visibility:hidden`;
  scene.append(sky, far, front);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  // The sky is two of the same picture side by side, so it can go round without a seam.
  const drift = sky.animate([{ translate: "-50% 0" }, { translate: "0 0" }], { duration: 260000, iterations: Infinity });
  drift.pause();

  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let width = 0,
    high = 0,
    time = 0,
    last = 0,
    raf = 0,
    visible = false;

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (now - last < 30) return; // wind needs no more than 30 pictures a second
    time += min(0.1, (now - last) / 1000);
    last = now;
    paint?.draw(width, high, time);
  }
  function play() {
    cancelAnimationFrame(raf);
    const moving = visible && !calm.matches && !!paint;
    if (moving) drift.play();
    else drift.pause();
    last = performance.now();
    raf = moving ? requestAnimationFrame(loop) : 0;
  }
  // Sows and draws everything anew, for this size of page.
  function build() {
    if (!paint || !scene.clientWidth) return;
    width = scene.clientWidth;
    high = far.clientHeight;
    const ratio = min(devicePixelRatio || 1, 2);
    const skyHigh = scene.clientHeight;
    front.width = width;
    front.height = skyHigh;
    paint.clouds(width, skyHigh);
    sky.width = width * 2;
    sky.height = skyHigh;
    const pen = sky.getContext("2d")!;
    pen.drawImage(front, 0, 0);
    pen.drawImage(front, width, 0);

    for (const canvas of [front, far]) {
      canvas.width = round(width * ratio);
      canvas.height = round(high * ratio);
    }
    paint.load(sow(FAR_HILLS, width, high));
    paint.draw(width, high, 0);
    far.getContext("2d")!.drawImage(front, 0, 0);
    paint.load(sow(HILLS, width, high));
    paint.draw(width, high, time);
    front.style.visibility = "visible";
    stand.style.visibility = "hidden";
  }

  const events = new AbortController();
  const { signal } = events;
  calm.addEventListener("change", play, { signal });
  front.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      paint = null;
      front.style.visibility = "hidden";
      stand.style.visibility = "visible";
      play();
    },
    { signal },
  );
  front.addEventListener(
    "webglcontextrestored",
    () => {
      paint = makePainter(gl);
      build();
      play();
    },
    { signal },
  );
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  // Sowing takes a moment, so it waits until the page has stopped changing size.
  let wait = 0;
  const resized = new ResizeObserver(() => {
    clearTimeout(wait);
    if (!width) build();
    else if (scene.clientWidth !== width || far.clientHeight !== high) wait = window.setTimeout(build, 150);
  });
  resized.observe(scene);

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(wait);
    events.abort();
    seen.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    for (const canvas of [sky, far, front]) canvas.remove();
    stand.style.visibility = "visible";
  };
}
