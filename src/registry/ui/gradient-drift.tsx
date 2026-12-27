"use client";

import { useEffect, useRef, type ReactNode } from "react";

const TYPES = ["halftone", "dither", "pixel", "grain", "smooth", "thread", "ribbed-glass", "smoke", "liquid-metal"] as const;
const SHAPES = ["mesh", "linear", "radial", "ribbon"] as const;
const COMPLEMENTARY = ["#07080f", "#1f4bff", "#fff0dc", "#ff8f2b", "#e8382c"];

type Look = {
  type: (typeof TYPES)[number];
  shape: (typeof SHAPES)[number];
  colors: string[];
  size: number;
  speed: number;
  texture: number;
  draggable: boolean;
};

// A gradient that drifts in slow waves, in four shapes and nine surfaces, from halftone dots to liquid metal.
// The colours move and the texture stays where it is. Anything inside sits on top.
export function GradientDrift({
  type = "halftone",
  shape = "mesh",
  colors = COMPLEMENTARY,
  size = 1,
  speed = 1,
  texture = 1,
  draggable = true,
  className = "h-96",
  children,
}: {
  type?: "halftone" | "dither" | "pixel" | "grain" | "smooth" | "thread" | "ribbed-glass" | "smoke" | "liquid-metal";
  shape?: "mesh" | "linear" | "radial" | "ribbon";
  colors?: string[];
  size?: number;
  speed?: number;
  texture?: number;
  draggable?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const gradient = useRef<ReturnType<typeof mountGradient>>(null);

  useEffect(() => {
    gradient.current = mountGradient(sceneRef.current!);
    return () => gradient.current?.stop();
  }, []);
  useEffect(() => gradient.current?.show({ type, shape, colors, size, speed, texture, draggable }));

  return (
    <div
      className={`relative isolate w-full overflow-hidden ${draggable ? "cursor-grab active:cursor-grabbing" : ""} ${className}`}
      style={{ backgroundColor: colors[0] }}
    >
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { cbrt, max, min, round, sqrt } = Math;

const START = 16.4; // seconds into the drift, where it starts and where it stays with reduced motion

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// The shape is worked out first, as one number for each pixel: its place in the list of inks, 0 to 5.
// The surface then changes that number, and only at the end does it become a colour.
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uPage; // in CSS pixels, as is every length below
uniform float uRatio;
uniform float uTime;
uniform float uSize;
uniform vec2 uMoved; // how far it was dragged, in heights of the page
uniform float uTexture;
uniform int uType;
uniform int uShape;
uniform vec3 uInk[6]; // in OKLab. The last one is the first again
out vec4 colour;

const float TAU = 6.2831853;

// Everything comes round again after 36 seconds. This is an angle that turns "n" times in that time.
float turn(float n) { return TAU * n * uTime / 36.; }

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
// Four layers, each less than half as strong as the one before. 0 to 1.
float cloud(vec2 p) {
  float sum = 0., weight = .6;
  for (int i = 0; i < 4; i++) {
    sum += weight * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    weight *= .42;
  }
  return sum;
}

vec3 toSrgb(vec3 lab) {
  vec3 lms = vec3(
    lab.x + .3963377774 * lab.y + .2158037573 * lab.z,
    lab.x - .1055613458 * lab.y - .0638541728 * lab.z,
    lab.x - .0894841775 * lab.y - 1.2914855480 * lab.z);
  lms *= lms * lms;
  vec3 c = clamp(vec3(
    dot(lms, vec3(4.0767416621, -3.3077115913, .2309699292)),
    dot(lms, vec3(-1.2684380046, 2.6097574011, -.3413193965)),
    dot(lms, vec3(-.0041960863, -.7034186147, 1.7076147010))), 0., 1.);
  return mix(12.92 * c, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c));
}
vec3 blend(float at) {
  at = clamp(at, 0., 4.999);
  float f = fract(at);
  return mix(uInk[int(at)], uInk[int(at) + 1], mix(f, smoothstep(0., 1., f), .6));
}

// From here on "q" is a spot in the picture, in heights of the page, from the top left.
float ribbonY(float x) {
  return .575 + .135 * sin(x * 4.6 - turn(4.) + .6) + .05 * sin(x * 8.6 - turn(7.) + 2.) + .02 * sin(x * 2. + turn(3.));
}

float mesh(vec2 q) {
  // The soft points: where each one is on the page, and its place in the list.
  const vec3 POINT[6] = vec3[6](
    vec3(0., 0., 1.), vec3(.62, -.02, 0.), vec3(1.02, .42, 2.),
    vec3(.44, .52, 2.5), vec3(.98, 1.04, 3.2), vec3(.04, .98, 4.3));
  q.x *= uPage.y / uPage.x;
  q += .07 * vec2(sin(q.y * 5. + 1. + turn(2.)), sin(q.x * 4.6 + turn(3.)));
  float sum = 0., all = 0.;
  for (int i = 0; i < 6; i++) {
    float n = float(i);
    vec2 d = q - POINT[i].xy - .05 * vec2(sin(turn(2.) + n * 2.), cos(turn(3.) + n * 3.));
    d.x *= 1.15;
    float near = pow(dot(d, d) + .02, -1.7);
    sum += near * POINT[i].z;
    all += near;
  }
  return sum / all;
}

float shape(vec2 q) {
  float wide = uPage.x / uPage.y;
  if (uShape == 0) return mesh(q);
  if (uShape == 1) return .25 + 4.1 * (q.y + .28 * (q.x - .5 * wide) + .06 * sin(turn(2.)));
  if (uShape == 2) {
    vec2 d = q - vec2(wide * .96 + .03 * sin(turn(2.)), 1.02);
    return 4.3 - 3.9 * length(d * vec2(.92, 1.)) * (1. + .05 * sin(turn(3.)));
  }
  // Across the ribbon: 0 on its middle line, and thinner where it is steep.
  float slope = (ribbonY(q.x + .004) - ribbonY(q.x - .004)) / .008;
  float s = (q.y - ribbonY(q.x)) / (.4 + .07 * sin(q.x * 3. + turn(5.))) / sqrt(1. + .6 * slope * slope);
  if (s < -.2) return (s + .42) / .22;
  if (s < 0.) return 2. + s / .2;
  if (s < .24) return 2. + s / .24;
  if (s < .56) return 3. + (s - .24) / .32;
  return 4. + (s - .56) / .64;
}

vec2 picture(vec2 px) {
  vec2 centre = vec2(.5 * uPage.x / uPage.y, .56);
  return (px / uPage.y - uMoved - centre) / uSize + centre;
}
float place(vec2 px) { return clamp(shape(picture(px)), 0., 5.); }

vec3 halftone(vec2 px) {
  // A grid tilted by about 30 degrees, which never moves.
  float gap = 15. * uTexture, soft = .6 / (gap * uRatio);
  const mat2 TILT = mat2(.8775826, -.4794255, .4794255, .8775826);
  vec2 grid = TILT * px / gap, corner = floor(grid - .5) + .5;
  // How much of this pixel each ink covers. A dot never reaches past the four nearest centres.
  float cover[6] = float[6](1., 0., 0., 0., 0., 0.);
  for (int i = 0; i < 4; i++) {
    vec2 centre = corner + vec2(i & 1, i >> 1);
    float at = place(centre * TILT * gap), off = distance(grid, centre);
    for (int k = 1; k < 6; k++) {
      // The dot of the next ink grows until it has closed over the one before.
      float grown = at - float(k - 1);
      if (grown > 0.) cover[k] = max(cover[k], smoothstep(soft, -soft, off - .74 * sqrt(min(grown, 1.))));
    }
  }
  vec3 lab = uInk[0];
  for (int k = 1; k < 6; k++) lab = mix(lab, uInk[k], cover[k]);
  return toSrgb(lab);
}

vec3 dither(vec2 px) {
  float cell = 4.5 * uTexture;
  vec2 at = floor(px / cell);
  ivec2 b = ivec2(at) & 7;
  int rank = 0; // in an 8 by 8 Bayer pattern
  for (int i = 0; i < 3; i++) {
    int x = (b.x >> i) & 1, y = (b.y >> i) & 1;
    rank += ((x ^ y) * 2 + y) << (2 * (2 - i));
  }
  return toSrgb(uInk[min(int(place((at + .5) * cell) + (float(rank) + .5) / 64.), 5)]);
}

vec3 pixels(vec2 px) {
  float cell = min(uPage.x, uPage.y) / 16. * uTexture;
  return toSrgb(blend(place((floor(px / cell) + .5) * cell)));
}

// Fine noise moves each speck along the list, so the colours scatter into each other.
vec3 grain(vec2 px) {
  vec2 speck = floor(px / (1.5 * uTexture));
  float shift = hash(speck) + hash(speck + 91.7) - 1.;
  return toSrgb(blend(place(px) + 1.15 * shift)) + .1 * (hash(speck + 17.) - .5);
}

vec3 thread(vec2 px) {
  vec2 q = picture(px);
  float at = place(px);
  float depth = uShape == 3 ? q.y - ribbonY(q.x) : .24 * shape(q);
  float line = depth * uPage.y * uSize / (10.9 * uTexture);
  line += 9. * (cloud(q * 3.2 + vec2(0., uTime * .12)) - .5) + 2. * sin(q.x * 7. + uTime * .9);
  float edge = length(vec2(dFdx(line), dFdy(line)));
  float thick = mix(.06, .36, smoothstep(0., .9, min(at, 5. - at)));
  return toSrgb(mix(uInk[0], blend(at), smoothstep(edge, -edge, abs(fract(line) - .5) - thick)));
}

vec3 ribbed(vec2 px) {
  float rib = 60. * uTexture, u = fract(px.x / rib), v = u - .5;
  // Each rib squeezes a wider slice into itself, and slants it.
  vec3 c = toSrgb(blend(place(px + v * rib * vec2(2.6, -1.75))));
  c *= 1. - .28 * pow(smoothstep(.5, 1., u), 2.);
  return c + .2 * smoothstep(.09, 0., u) * (.25 + c) * (1. - .6 * c);
}

vec3 smoke(vec2 px) {
  vec2 p = px / uPage.y / uTexture, u = p * 2.5 + vec2(0., uTime * .16);
  vec2 bend = vec2(cloud(u + 3.1), cloud(u + vec2(8.3, 2.8))) - .5;
  u = u * 1.3 + bend * .5;
  float lump = cloud(u), above = cloud(u + vec2(-.03, .13)), wisp = cloud(p * 8. + vec2(0., uTime * .42) + bend * 1.4) - .5;
  float at = shape(picture(px) + vec2(0., (lump - .5) * .42 + wisp * .12));
  // Lit from above: darker, and deeper in colour, under each lump.
  float light = clamp(.62 + (lump - above) * 3.8 + wisp * .9, 0., 1.);
  at += (1. - light) * .95 * smoothstep(1.9, 3.1, at) * smoothstep(4.4, 3.4, at);
  float warm = smoothstep(1.1, 1.9, at) * smoothstep(4.3, 3.6, at);
  float shown = smoothstep(-.5, 1.4, at) * smoothstep(5.6, 3.9, at) * mix(mix(.45, .82, warm), 1., light);
  return toSrgb(mix(uInk[0], blend(clamp(at, .95, 4.2)), shown));
}

vec3 metal(vec2 px) {
  vec2 p = px / uPage.y * 2.5 / uTexture;
  vec2 a = vec2(noise(p * 1.1 + vec2(2., uTime * .22)), noise(p * 1.1 + vec2(11., -uTime * .18))) - .5;
  vec2 b = vec2(noise(p * 1.7 + a * 2.6 + vec2(5., uTime * .2)), noise(p * 1.7 + a * 2.6 + 31.)) - .5;
  float at = shape(picture(px) + b * vec2(.09, .17));
  // The list repeats about four times, and the noise folds the repeats into loops and pools.
  float r = fract(at * .55 + b.x * 2.2 + a.y * 1.4);
  float fold = r < .16 ? r / .16 : r < .27 ? 1. + (r - .16) / .11 : r < .36 ? 2. + (r - .27) / .09
    : r < .5 ? 3. + (r - .36) / .14 : 4. + min(1., (r - .5) / .22);
  vec3 lab = blend(fold);
  lab.x += .06 * pow(.5 + .5 * cos((r - .27) * TAU), 7.);
  return toSrgb(mix(uInk[0], lab, .98 * smoothstep(-1., 1.3, at) * smoothstep(5.8, 4.2, at)));
}

void main() {
  vec2 px = vec2(gl_FragCoord.x, uPage.y * uRatio - gl_FragCoord.y) / uRatio;
  vec3 c;
  if (uType == 0) c = halftone(px);
  else if (uType == 1) c = dither(px);
  else if (uType == 2) c = pixels(px);
  else if (uType == 3) c = grain(px);
  else if (uType == 5) c = thread(px);
  else if (uType == 6) c = ribbed(px);
  else if (uType == 7) c = smoke(px);
  else if (uType == 8) c = metal(px);
  else c = toSrgb(blend(place(px)));
  // Too faint to see, but it keeps stripes out of the dark parts.
  if (uType > 3) c += (hash(gl_FragCoord.xy) + hash(gl_FragCoord.xy + 5.) - 1.) / 170.;
  colour = vec4(c, 1.);
}`;

// "#rrggbb" to OKLab, where blends stay bright.
function toLab(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  const l = cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b),
    m = cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b),
    s = cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function makePainter(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) ?? "GradientDrift: shader failed");
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [page, ratioAt, clock, moved, size, texture, type, shape, ink] = ["uPage", "uRatio", "uTime", "uMoved", "uSize", "uTexture", "uType", "uShape", "uInk"].map(at);

  return (look: Look, time: number, ratio: number, x: number, y: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(page, width / ratio, height / ratio);
    gl.uniform1f(ratioAt, ratio);
    gl.uniform1f(clock, time);
    gl.uniform2f(moved, x, y);
    gl.uniform1f(size, look.size);
    gl.uniform1f(texture, look.texture);
    gl.uniform1i(type, TYPES.indexOf(look.type));
    gl.uniform1i(shape, SHAPES.indexOf(look.shape));
    gl.uniform3fv(ink, [...look.colors.slice(0, 5), look.colors[0]].flatMap(toLab));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountGradient(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null; // the plain background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let look: Look | null = null,
    time = START,
    x = 0,
    y = 0,
    held: { id: number; x: number; y: number } | null = null,
    ratio = 1,
    last = 0,
    raf = 0,
    visible = false;

  function draw() {
    if (!look || !canvas.width || !canvas.height) return;
    paint?.(look, calm.matches ? START : time, ratio, x, y);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (last) time += min(0.1, (now - last) / 1000) * look!.speed;
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches && look?.speed) raf = requestAnimationFrame(loop);
    else draw();
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the picture looks soft.
    // Smoke and metal are the most work, and too soft to need many.
    const most = look?.type === "smoke" || look?.type === "liquid-metal" ? 1500000 : 4000000;
    ratio = min(devicePixelRatio || 1, 3, sqrt(most / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
  // Dragged with a mouse or pen; a finger scrolls the page. Text can still be selected, and links and buttons still work.
  const root = main.parentElement!;
  root.addEventListener(
    "pointerdown",
    (event) => {
      const target = event.target as Element;
      if (!look?.draggable || event.pointerType === "touch" || event.button !== 0) return;
      if (target.closest("a, button, input, select, textarea, label, [contenteditable]")) return;
      if ([...target.childNodes].some((node) => node.nodeType === Node.TEXT_NODE && node.textContent!.trim())) return;
      held = { id: event.pointerId, x: event.clientX / root.clientHeight - x, y: event.clientY / root.clientHeight - y };
      root.style.userSelect = "none";
    },
    { signal },
  );
  root.addEventListener(
    "pointermove",
    (event) => {
      if (held?.id !== event.pointerId) return;
      // Only once it moves, so that a plain click still reaches what is under it.
      root.setPointerCapture(event.pointerId);
      x = max(-1.2, min(1.2, event.clientX / root.clientHeight - held.x));
      y = max(-0.7, min(0.7, event.clientY / root.clientHeight - held.y));
      if (calm.matches || !look?.speed) draw();
    },
    { signal },
  );
  for (const end of ["pointerup", "pointercancel"] as const)
    root.addEventListener(
      end,
      () => {
        held = null;
        root.style.userSelect = "";
      },
      { signal },
    );
  calm.addEventListener("change", play, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      paint = null;
    },
    { signal },
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      paint = makePainter(gl);
      draw();
    },
    { signal },
  );
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(main);
  const resized = new ResizeObserver(size);
  resized.observe(main);

  return {
    show(next: Look) {
      const before = look;
      look = next;
      if (before?.shape !== next.shape) x = y = 0;
      if (before?.type !== next.type) size();
      if (before?.speed !== next.speed) play();
      else draw();
    },
    stop() {
      root.style.userSelect = "";
      cancelAnimationFrame(raf);
      events.abort();
      seen.disconnect();
      resized.disconnect();
      // Browsers allow only a few contexts at once: hand this one back.
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
