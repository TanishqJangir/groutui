"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Ribbons of liquid chrome on white. They come in from the left as one band and part into four, and glints
// that break into colours run along them. Anything inside sits on top.
export function ChromeRibbons({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountRibbons(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-white ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { max, min, round, sqrt } = Math;

const START = 2.4; // seconds into the flow, where the ribbons come in
const STILL = 4.2; // a moment with a glint on most of the ribbons

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// Laid out on a sheet 1520 wide, with y pointing down. The band comes in at y = 427.
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uReach; // how far along the sheet the ribbons have come in
out vec4 colour;

// Front to back: where the bend starts, where it ends, how far down it goes, and the length of one wave of light.
const vec4 BEND[4] = vec4[4](
  vec4(255., 1480., 343., 1450.), vec4(780., 1640., -200., 1200.),
  vec4(597., 1632., -450., 850.), vec4(886., 1600., 150., 1200.));
// Where the glint is after three seconds, and how much the light wavers on its way.
const vec2 GLINT[4] = vec2[4](vec2(880., .02), vec2(880., .04), vec2(870., .16), vec2(1010., .03));
const float RIM = 18.;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

// What the chrome mirrors, from dark to light, over one wave: a soft glow, a gap, a hard front, then a long fade.
// "blur" is how much of the wave one pixel covers.
float mirrored(float wave, float blur) {
  float u = fract(wave + .2) - .2, w = min(blur, .1);
  float front = smoothstep(-.035 - w, w, u) * (1. - smoothstep(.05, .8, u));
  float glow = .85 * smoothstep(-.2, -.1, u) * (1. - smoothstep(-.1 - w, -.05 + w, u));
  float gap = .34 * smoothstep(-.14, -.08, u) * step(u, .1);
  return mix(max(max(front, glow), gap), .5, smoothstep(.15, .6, blur));
}

// Red runs a little ahead and blue a little behind, so a hard front breaks into colours and a long fade does not.
vec3 chrome(float wave, float blur, float cool) {
  const float SPLIT = .014;
  vec3 light = vec3(mirrored(wave + SPLIT, blur), mirrored(wave, blur), mirrored(wave - SPLIT, blur));
  return mix(mix(vec3(.54, .53, .61), vec3(.57, .6, .68), cool), vec3(.972, .975, 1.), light);
}

// Colour of one ribbon at "p", and in the last place how much of the pixel it covers.
vec4 ribbon(int i, vec2 p, float px) {
  vec4 bend = BEND[i];
  // The nearest point on the middle of the ribbon, in two steps from straight above or below.
  float x = p.x, y, slope, s;
  for (int n = 0; n < 3; n++) {
    float t = clamp((x - bend.x) / (bend.y - bend.x), 0., 1.);
    s = t * t * (3. - 2. * t);
    y = 427. + bend.z * s;
    slope = bend.z * 6. * t * (1. - t) / (bend.y - bend.x);
    if (n < 2) x -= (x - p.x + (y - p.y) * slope) / (1. + slope * slope);
  }
  float off = distance(p, vec2(x, y)), wide = 62. + 20. * s * (1. - s);
  float cover = clamp((wide - off) / px + .5, 0., 1.) * (1. - smoothstep(uReach - 300., uReach, x));
  if (cover <= 0.) return vec4(0.);

  float wave = (x - GLINT[i].x) / bend.w - (uTime - 3.) / 6.;
  wave += GLINT[i].y * sin(.0105 * (x - 1150.) + .5 * sin(uTime * .23 + float(i)));
  float cool = .5 + .5 * sin(x * .005 - uTime * .4 + float(i) * 2.);

  // A shallow face with a round rim on either side. The more the chrome tilts, the earlier in the wave it looks.
  float flat_ = wide - RIM, f = off / flat_, r = (off - flat_) / RIM * 2. - 1.;
  vec3 face = chrome(wave - .8 * pow(f, 3.5), 2.8 * pow(f, 2.5) / flat_ * px, cool);
  vec3 rim = chrome(wave - .45 + .35 * r * r, 1.4 * abs(r) / RIM * px, cool);
  // The rim is too narrow to mirror much: most of what it shows is its own roundness.
  rim = mix(rim, mix(vec3(.84, .85, .91), vec3(.54, .54, .62), smoothstep(0., 1., abs(r))), .6);
  float seam = off - flat_;
  vec3 c = mix(face, rim, clamp(seam / px + .5, 0., 1.));
  c = mix(c, vec3(.7, .55, .57), .5 * exp(-seam * seam / (1. + px * px)));
  return vec4(c, cover);
}

void main() {
  // As wide as the page. On a tall page it is larger than that, and shows the part where the ribbons split.
  float size = max(uRes.x / 1520., uRes.y / 1400.);
  float left = (1520. - uRes.x / size) * .57;
  // The band lies halfway down a 16:9 page, and lower on others, where a headline needs the room above it.
  float band = min(.62, .5 + abs(427. * size / uRes.y - .5)) * uRes.y;
  vec2 p = vec2(gl_FragCoord.x / size + left, 427. + (uRes.y - gl_FragCoord.y - band) / size);

  vec3 c = vec3(0.);
  float covered = 0.;
  for (int i = 0; i < 4 && covered < 1.; i++) {
    vec4 one = ribbon(i, p, 1. / size);
    // Where ribbons share an edge they cover the same part of the pixel, not each a part of their own.
    float more = max(one.a - covered, 0.);
    c += one.rgb * more;
    covered += more;
  }
  // Fine grain, so the long fades show no bands.
  c += (1. - covered) + (hash(gl_FragCoord.xy) - .5) * .008 * covered;
  colour = vec4(c, 1.);
}`;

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
    throw new Error(gl.getProgramInfoLog(program) ?? "ChromeRibbons: shader failed");
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const [res, clock, reached] = ["uRes", "uTime", "uReach"].map((name) => gl.getUniformLocation(program, name));

  return (time: number, reach: number) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform1f(reached, reach);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountRibbons(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the white background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = START,
    last = 0,
    raf = 0,
    visible = false;

  function draw() {
    if (!canvas.width || !canvas.height) return;
    if (calm.matches) paint?.(STILL, 1e4);
    else paint?.(time, (time - START) * 1500);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (last) time += min(0.1, (now - last) / 1000);
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else draw();
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the rims look soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2200000 / max(1, W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    draw();
  }

  const events = new AbortController();
  const { signal } = events;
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

  return () => {
    cancelAnimationFrame(raf);
    events.abort();
    seen.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
