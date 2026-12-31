"use client";

import { useEffect, useRef, type ReactNode } from "react";

const PAINTS = ["light-dark(#1d3fae, #10225f)", "light-dark(#f6f1e7, #e9dfcf)", "light-dark(#8db9ec, #2f62d0)", "#f0705a", "light-dark(#131b3d, #070b1e)"];

// Marbled paper, the kind inside the covers of old books. Stripes of paint are combed into feathers and shells, and every
// so often another comb goes through them. The cursor is a stylus: it drags the wet paint along, which then settles back.
export function CombedMarble({
  colors = PAINTS,
  size = 64,
  speed = 1,
  className = "min-h-[36rem]",
  children,
}: {
  colors?: string[];
  size?: number;
  speed?: number;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const trayRef = useRef<ReturnType<typeof mountTray>>(undefined);

  useEffect(() => {
    const tray = mountTray(sceneRef.current!);
    trayRef.current = tray;
    return () => tray?.stop();
  }, []);
  useEffect(() => trayRef.current?.show({ colors, size, speed }));

  return (
    <div style={{ backgroundColor: colors[0] }} className={`relative isolate w-full overflow-clip ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div ref={sceneRef} className="sticky top-0 h-full max-h-dvh" />
      </div>
      {children}
    </div>
  );
}

const { exp, hypot, max, min, round, sqrt } = Math;

type Look = { colors: string[]; size: number; speed: number };

// What the combs do in turn: how far the fine one pulls, how far the wide one pulls, and how much that one sways.
const COMBS = [
  [1.05, 0, 0],
  [1, 1.5, 0.75],
  [1.1, 2.1, 0],
];
const REST = 15; // seconds from one comb to the next
const PASS = 4.5; // seconds a comb takes from top to bottom
const HEAL = 4; // seconds in which most of what the cursor did settles
const STYLUS = 26; // pixels to the side in which the paint comes along
const COARSE = 3; // pixels of the page to one of the map of what the cursor moved

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// For every spot, how far away its paint came from. Dragging looks that up a little further back along the stroke.
const DRAG = `#version 300 es
precision highp float;
uniform sampler2D uMoved;
uniform vec2 uPage;
uniform vec4 uStroke; // from, to
uniform float uKeep;
out vec4 result;
void main() {
  vec2 p = gl_FragCoord.xy * ${COARSE}., path = uStroke.zw - uStroke.xy, away = p - uStroke.xy;
  away -= path * clamp(dot(away, path) / max(dot(path, path), .0001), 0., 1.);
  vec2 back = -path * exp(-length(away) / ${STYLUS}.);
  result = vec4((back + texture(uMoved, (p + back) / uPage).xy) * uKeep, 0., 1.);
}`;

const SHOW = `#version 300 es
precision highp float;
uniform sampler2D uMoved;
uniform vec2 uPage; // in CSS pixels
uniform float uRatio;
uniform float uSize;
uniform float uTime;
uniform float uFront; // how far down the comb is, 0 to 1
uniform vec3 uFrom;
uniform vec3 uTo;
uniform vec3 uPaint[5];
out vec4 colour;

// The stripes as they were poured: paint, and where each ends.
const int N = 10;
const int PAINT[N] = int[N](0, 1, 2, 4, 1, 3, 0, 2, 1, 4);
const float END[N] = float[N](.2, .245, .37, .43, .53, .62, .76, .84, .94, 1.);
const float ROUND = 4.6; // all of them, in teeth of the comb

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// How much the paint at x is pulled by a comb with a tooth at every whole number: a sharp peak at the tooth.
float teeth(float x, float sharp) { return exp(-abs(fract(x) - .5) * sharp); }

void main() {
  vec2 px = gl_FragCoord.xy / uRatio;
  px += texture(uMoved, px / uPage).xy;
  vec2 p = vec2(px.x - .5 * uPage.x, uPage.y - px.y) / uSize;

  float high = uPage.y / uSize;
  float done = smoothstep(0., 2.5, uFront * (high + 5.) - p.y - 1.2 * sin(p.x * .35));
  vec3 comb = mix(uFrom, uTo, done);

  // The last comb is undone first. No hand is quite steady.
  p += .16 * (vec2(noise(p * .55), noise(p * .55 + 40.)) - .5);
  float sway = comb.z * sin(p.y * 1.05);
  p.y += comb.y * .5 * cos((p.x + sway) * 1.0472);
  p.x += sway * .55;
  p.y -= comb.x * teeth(p.x, 7.);

  float v = p.y + uTime * .05 + 1.1 * noise(vec2(p.x * .16, p.y * .3 + 7.)) + .22 * noise(p * vec2(.9, 1.4));
  v /= ROUND;
  float soft = clamp(fwidth(v) * .75, .0005, .12);
  v = fract(v);
  vec3 c = uPaint[PAINT[N - 1]];
  c = mix(c, uPaint[PAINT[0]], smoothstep(-soft, soft, v));
  for (int i = 0; i < N; i++) c = mix(c, uPaint[PAINT[(i + 1) % N]], smoothstep(-soft, soft, v - END[i]));

  // The tooth of the paper.
  c *= .985 + .03 * noise(px * .9);
  colour = vec4(c + (hash(gl_FragCoord.xy) - .5) / 90., 1.);
}`;

function makePainter(gl: WebGL2RenderingContext) {
  // Fractions in a texture. Every device with WebGL 2 that lacks this one simply has no stylus.
  const able = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");
  gl.bindVertexArray(gl.createVertexArray());
  const [drag, show] = [DRAG, SHOW].map((source) => {
    const program = gl.createProgram()!;
    for (const [type, text] of [
      [gl.VERTEX_SHADER, VERT],
      [gl.FRAGMENT_SHADER, source],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "CombedMarble: shader failed");
    return { program, at: (name: string) => gl.getUniformLocation(program, name) };
  });
  let sheets: { texture: WebGLTexture; frame: WebGLFramebuffer }[] = [];
  let wide = 1,
    high = 1;

  return {
    able: !!able,
    size(W: number, H: number) {
      for (const { texture, frame } of sheets) {
        gl.deleteTexture(texture);
        gl.deleteFramebuffer(frame);
      }
      wide = max(1, round(W / COARSE));
      high = max(1, round(H / COARSE));
      sheets = [0, 1].map(() => {
        const texture = gl.createTexture()!;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA16F, wide, high);
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
        for (const way of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, way, gl.LINEAR);
        const frame = gl.createFramebuffer()!;
        gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
        return { texture, frame };
      });
    },
    drag(stroke: number[], keep: number) {
      gl.useProgram(drag.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, sheets[1].frame);
      gl.viewport(0, 0, wide, high);
      gl.bindTexture(gl.TEXTURE_2D, sheets[0].texture);
      gl.uniform2f(drag.at("uPage"), wide * COARSE, high * COARSE);
      gl.uniform4fv(drag.at("uStroke"), stroke);
      gl.uniform1f(drag.at("uKeep"), keep);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      sheets.reverse();
    },
    show(paints: number[], size: number, ratio: number, time: number, front: number, from: number[], to: number[]) {
      const { width, height } = gl.canvas;
      gl.useProgram(show.program);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.bindTexture(gl.TEXTURE_2D, sheets[0].texture);
      gl.uniform2f(show.at("uPage"), width / ratio, height / ratio);
      gl.uniform1f(show.at("uRatio"), ratio);
      gl.uniform1f(show.at("uSize"), size);
      gl.uniform1f(show.at("uTime"), time);
      gl.uniform1f(show.at("uFront"), front);
      gl.uniform3fv(show.at("uFrom"), from);
      gl.uniform3fv(show.at("uTo"), to);
      gl.uniform3fv(show.at("uPaint"), paints);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}

function mountTray(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  // It must not fade its colour, or the one read below is the one it is leaving.
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;transition:none";
  canvas.width = 0; // nothing to draw on until it has its size
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the plain background stays
  main.appendChild(canvas);
  const root = main.parentElement!.parentElement!;
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let painter: ReturnType<typeof makePainter> | null = makePainter(gl);
  let look: Look | null = null,
    paints: number[] = [];
  let clock = 0, // for the combs
    drift = 0,
    turn = 0,
    ratio = 1,
    last = 0,
    raf = 0,
    visible = false;
  let stylus: number[] | null = null,
    aim: number[] = [];

  function draw() {
    if (!look || !canvas.width || !canvas.height) return;
    // The first comb goes through plain stripes.
    const from = turn ? COMBS[(turn - 1) % COMBS.length] : [0, 0, 0];
    painter?.show(paints, look.size, ratio, drift, calm.matches ? 1 : min(1, clock / PASS), from, COMBS[turn % COMBS.length]);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = min(0.05, max(0, now - last) / 1000);
    last = now;
    clock += step * look!.speed;
    drift += step * look!.speed;
    if (clock > REST) {
      clock = 0;
      turn++;
    }
    if (painter?.able) {
      let keep = exp(-step / HEAL);
      if (stylus) {
        // Short strokes, as a long one would tear the paint.
        const follow = 1 - exp(-step * 22);
        const to = stylus.map((from, i) => from + (aim[i] - from) * follow);
        const parts = min(12, Math.ceil(hypot(to[0] - stylus[0], to[1] - stylus[1]) / 8));
        for (let i = 0; i < parts; i++) {
          const [a, b] = [i / parts, (i + 1) / parts].map((t) => stylus!.map((from, k) => from + (to[k] - from) * t));
          painter.drag([...a, ...b], keep);
          keep = 1;
        }
        stylus = to;
      }
      if (keep < 1) painter.drag([0, 0, 0, 0], keep);
    }
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = performance.now();
    if (visible && look && !calm.matches) raf = requestAnimationFrame(loop);
    else draw();
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    if (!W || !H) return;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the picture looks soft.
    ratio = min(devicePixelRatio || 1, 2, sqrt(4e6 / (W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    painter?.size(W, H);
    draw();
  }
  // Any CSS colour, light-dark() included, as red, green and blue from 0 to 1.
  function mix() {
    if (!look) return;
    const { colors } = look;
    paints = Array.from({ length: 5 }, (_, i) => {
      canvas.style.color = colors[i % colors.length];
      pen.fillStyle = getComputedStyle(canvas).color;
      pen.fillRect(0, 0, 1, 1);
      return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => part / 255);
    }).flat();
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
  root.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch") return;
      const box = canvas.getBoundingClientRect();
      aim = [event.clientX - box.left, box.bottom - event.clientY];
      stylus ??= aim;
    },
    { signal, passive: true },
  );
  root.addEventListener("pointerleave", () => (stylus = null), { signal });
  calm.addEventListener("change", play, { signal });
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", mix, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      painter = null;
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      painter = makePainter(gl);
      size();
    },
    { signal },
  );
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(mix);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(main);
  const resized = new ResizeObserver(size);
  resized.observe(main);

  return {
    show(next: Look) {
      const first = !look;
      look = next;
      mix();
      if (first) play();
    },
    stop() {
      cancelAnimationFrame(raf);
      events.abort();
      theme.disconnect();
      seen.disconnect();
      resized.disconnect();
      // Browsers allow only a few contexts at once: hand this one back.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
