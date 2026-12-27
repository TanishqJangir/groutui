"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A humpback whale rising towards the light. It rows with its fins under a moving surface, and light ripples
// over its back. The cursor is a diver's torch: it picks the whale and the plankton out of the dark.
// Anything inside sits on top.
export function Humpback({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountWhale(sceneRef.current!), []);

  return (
    <div
      className={`relative isolate w-full overflow-hidden bg-[#010d15] bg-[radial-gradient(120%_110%_at_92%_-12%,#a9c4d6,#2c7ba6_22%,#0b4a6c_42%,#042538_66%,#010d15)] ${className}`}
    >
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { exp, floor, max, min, sqrt } = Math;

const START = 3; // seconds into the swim, a moment with both fins spread

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// Laid out on a sheet 1448 wide, with y pointing down from the top of the scene.
const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uUnit; // pixels to a unit
uniform vec2 uShift; // where the top left corner of the page lies on the sheet
uniform float uTime;
uniform vec3 uTorch; // where the light of the cursor is, and how bright
uniform sampler2D uWhale;
uniform sampler2D uFin;
out vec4 colour;

const vec2 SUN = vec2(1330., -190.);
const vec2 NOSE = vec2(1303., 146.);

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p) {
  float sum = 0., part = .5;
  for (int i = 0; i < 4; i++) { sum += part * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; part *= .5; }
  return sum;
}
mat2 turn(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }

// The net of light that waves cast on what is below them.
float caustics(vec2 p) {
  p += .5 * vec2(noise(p * .7 + uTime * .22), noise(p * .7 - uTime * .19 + 9.));
  float a = abs(noise(p + uTime * .24) - .5), b = abs(noise(p * 1.7 - uTime * .2 + 4.) - .5);
  return pow(1. - min(1., 2.4 * min(a, b * 1.15)), 5.);
}

// The open water: night blue at the bottom left, and pale where the sun comes through at the top right.
vec3 water(vec2 p) {
  vec2 o = (p - SUN) * vec2(.8, 1.);
  float d = length(o);
  vec3 c = mix(vec3(.004, .046, .076), vec3(.008, .118, .18), smoothstep(1250., 640., d));
  c = mix(c, vec3(.03, .285, .41), smoothstep(860., 420., d));
  c = mix(c, vec3(.33, .57, .69), smoothstep(610., 290., d));
  c = mix(c, vec3(.86, .89, .91), smoothstep(470., 190., d));
  return c * mix(1., .72, smoothstep(520., 900., p.y));
}

// Shafts of sunlight that fan out from the sun and drift.
float shafts(vec2 p) {
  vec2 o = p - SUN;
  float a = atan(o.x, o.y), d = length(o);
  if (d > 1150.) return 0.;
  float s = noise(vec2(a * 13. + uTime * .05, uTime * .09)) * .6 + noise(vec2(a * 31. - uTime * .07, uTime * .13 + 5.)) * .4;
  return smoothstep(.42, .85, s) * smoothstep(1150., 200., d) * smoothstep(120., 340., d);
}

// The surface seen from below, in perspective: the closer to its edge, the further away.
vec3 surface(vec3 c, vec2 p) {
  float edge = 78. + 10. * sin(p.x * .006 + uTime * .3) + 9. * (noise(vec2(p.x * .018 - uTime * .25, 3.)) - .5);
  float up = (edge - p.y) / 78.;
  if (up <= 0.) return c;
  float z = 1. / (up + .09);
  vec2 q = vec2((p.x - 1050.) * .0052 * z, z * 1.5);
  q += .5 * vec2(noise(q * 1.3 + uTime * .3), noise(q * 1.3 - uTime * .26));
  float w = fbm(q * vec2(1.5, 2.6) + vec2(uTime * .16, uTime * .34));
  float fold = 1. - abs(2. * w - .95);
  float sun = smoothstep(420., 1330., p.x), near = smoothstep(0., .5, up);
  vec3 dark = mix(vec3(.01, .075, .115), vec3(.42, .60, .70), sun * sun * sun);
  vec3 lit = mix(vec3(.05, .24, .34), vec3(.93, .95, .97), smoothstep(.1, .85, sun));
  vec3 s = mix(dark, lit, smoothstep(.5, 1., fold) * (.35 + .65 * sun));
  s += vec3(.7, .85, .95) * pow(max(fold, 0.), 22.) * sun * .6;
  return mix(c, s, near * mix(.8, .62, sun));
}

// Plankton and dust in the water, in three depths. Gives how much light each pixel gets from them.
float plankton(vec2 p) {
  float sum = 0.;
  for (int i = 0; i < 3; i++) {
    float size = 46. + 44. * float(i);
    vec2 q = (p + vec2(uTime * (5. + 3. * float(i)), -uTime * (2. + float(i)))) / size + float(i) * 17.3;
    q += .25 * sin(q.yx * 1.7 + uTime * .3);
    vec2 cell = floor(q);
    float r = hash(cell), s = hash(cell + 7.7);
    if (r > .5) continue;
    vec2 at = .25 + .5 * vec2(hash(cell + 3.1), hash(cell + 5.9));
    float wide = (.7 + 1.5 * s * s * (1. + .5 * float(i))) / size, soft = 1.1 / (uUnit * size);
    sum += smoothstep(wide + soft, wide * .2, length(q - at - cell)) * (.25 + .75 * s) * (.6 + .4 * sin(uTime * (.6 + s) + r * 40.));
  }
  return sum;
}

// Lights skin: what the sun reaches, the light that ripples over it, and the torch.
// "tilt" is the slope of the skin across the sheet, and "open" how much it faces the surface.
vec3 light(vec3 skin, vec2 p, vec2 tilt, float open, float depth) {
  float sun = smoothstep(1180., 330., length((p - SUN) * vec2(.8, 1.)));
  float net = open * sun > .02 ? caustics(p * .017) * open * sun : 0.;
  vec3 c = skin * mix(vec3(.10, .20, .27), vec3(.80, .92, .98), sun);
  c += skin * vec3(.8, .95, 1.) * net * .9;
  vec2 to = uTorch.xy - p;
  float d = length(to), beam = exp(-d * d / 26000.) * uTorch.z;
  float face = clamp(.62 + dot(tilt, to / (d + 60.)) * 1.7, 0., 1.7);
  c += skin * vec3(1., .93, .80) * beam * face;
  c = mix(c, 1. - exp(-c * vec3(1.4, 1.52, 1.58)), smoothstep(.3, 1., c)); // bright skin keeps its marks
  // The further away, the more it takes on the colour of the water.
  return mix(c, water(p), depth);
}

// A fin bent along an arc. "from" is the shoulder, "aim" the way it leaves the body, "bend" how far it turns
// from there to its tip, and "size" its length and half its width.
vec4 fin(vec2 p, vec2 from, float aim, float bend, vec2 size, float side, float lag) {
  vec2 q = (p - from) * turn(aim);
  float r = size.x / (abs(bend) < .02 ? .02 : bend);
  vec2 o = q - vec2(0., r);
  float a = atan(o.x, -o.y * sign(r));
  float u = a * abs(r) / size.x;
  float v = (r - length(o) * sign(r)) * side / size.y;
  if (u < -.03 || u > 1.03) return vec4(0.);
  v += .22 * u * u * sin(u * 3.2 - lag);
  if (abs(v) > 1.25) return vec4(0.);
  return textureLod(uFin, vec2((u + .02) / 1.04, .5 + v / 2.5), log2(1540. / (size.x * uUnit)));
}
float luma(vec2 at) { return dot(textureLod(uWhale, at, 1.5).rgb, vec3(.33)); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uUnit + uShift;
  float beat = uTime * .62;

  vec3 c = water(p);
  float rays = shafts(p);
  c += vec3(.10, .24, .30) * rays * .42;
  c = surface(c, p);

  // The whole whale drifts, and its body bends a little more towards the tail.
  vec2 w = p - vec2(5. * sin(beat * .5), 7. * sin(beat));
  float tail = clamp((NOSE.x - w.x) / 900., 0., 1.);
  w.y -= (9. * tail * tail * 1.6 - 2.) * sin(beat - tail * 2.4 + .5);
  float row = sin(beat - .4);

  // The far fin hangs behind the body, in its shade.
  vec4 far = fin(w, vec2(1012., 470.), 1.50 + .10 * row, .20 + .16 * sin(beat - 1.5), vec2(330., 47.), -1., beat);
  if (far.a > 0.) c = mix(c, light(far.rgb * .74, p, vec2(0.), .15, .34), far.a);

  // The body, turned about the nose.
  vec2 at = ((w - NOSE) * turn(.13) / 1092. * 1.03 + vec2(.976, .040)) * vec2(1., 2048. / 1671.);
  if (at == clamp(at, 0., 1.)) {
    vec4 one = textureLod(uWhale, at, max(0., log2(1990. / (1092. * uUnit)) - .3));
    if (one.a > 0.) {
      float e = .0022, l = luma(at);
      vec2 tilt = vec2(luma(at - vec2(e, 0.)) - luma(at + vec2(e, 0.)), luma(at - vec2(0., e)) - luma(at + vec2(0., e))) * 2.;
      // Deep black with the pale marks left in, as on a grown whale.
      vec3 skin = pow(one.rgb, vec3(1.32)) * 1.05;
      float back = smoothstep(-.02, .22, w.y - (146. + (NOSE.x - w.x) * .5));
      vec3 lit = light(skin, p, tilt, 1. - .6 * back, .05 + .10 * tail);
      // A thin line of sun along the back, where the skin turns away from us.
      float above = textureLod(uWhale, at - vec2(-.004, .011), 2.).a;
      lit += vec3(.42, .60, .70) * (1. - above) * smoothstep(1100., 350., length(p - SUN)) * .22;
      c = mix(c, lit, one.a);
    }
  }

  // The near fin, white and in full light.
  vec2 root = vec2(842., 512.);
  float aim = 2.34 - .10 * row, bend = .72 + .20 * sin(beat - 1.3);
  vec4 near = fin(w, root, aim, bend, vec2(560., 36.), -1., beat);
  if (near.a > 0.) {
    float gone = length(w - root) / 560.;
    c = mix(c, light(near.rgb * (1.12 - .1 * gone), p, vec2(0., -.2), .55, .03) + near.rgb * vec3(.31, .345, .36), near.a);
  }

  // What floats between us and the whale.
  float sunny = smoothstep(1300., 250., length(p - SUN));
  float beam = exp(-dot(p - uTorch.xy, p - uTorch.xy) / 30000.) * uTorch.z;
  c += vec3(.55, .78, .88) * plankton(p) * (.10 + .38 * sunny + 1.1 * beam);
  c += vec3(.10, .24, .30) * rays * .16;
  if (beam > .01) c += vec3(.10, .15, .16) * beam * (.35 + .5 * fbm(p * .012 + uTime * .1));

  // Fine grain, which also hides bands in the dark water.
  colour = vec4(c + (hash(gl_FragCoord.xy + fract(uTime) * 61.) - .5) * .014, 1.);
}`;

function makePainter(gl: WebGL2RenderingContext, pictures: HTMLImageElement[]) {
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
    throw new Error(gl.getProgramInfoLog(program) || "Humpback: shader failed");
  gl.useProgram(program);
  gl.bindVertexArray(gl.createVertexArray());
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [res, unit, shift, clock, torch] = ["uRes", "uUnit", "uShift", "uTime", "uTorch"].map(at);

  ["uWhale", "uFin"].forEach((name, i) => {
    gl.uniform1i(at(name), i);
    gl.activeTexture(gl.TEXTURE0 + i);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pictures[i]);
    gl.generateMipmap(gl.TEXTURE_2D);
  });

  return (time: number, pixels: number, corner: number[], light: number[]) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(unit, pixels);
    gl.uniform2fv(shift, corner);
    gl.uniform1f(clock, time);
    gl.uniform3fv(torch, light);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

function mountWhale(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.2s";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the plain water stays
  main.append(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const pictures = ["whale", "fin"].map((name) => {
    const picture = new Image();
    picture.src = `/demo/humpback/${name}.webp`;
    return picture;
  });
  let paint: ReturnType<typeof makePainter> | null = null;
  let time = START,
    last = 0,
    raf = 0,
    unit = 1, // CSS pixels to a unit
    visible = false;
  let corner = [0, 0];
  // The torch swims after the cursor: where it is and how bright, and where it is going.
  const torch = [900, 400, 0],
    goal = [900, 400, 0];

  function draw() {
    if (!canvas.width || !canvas.height) return;
    paint?.(time, (canvas.width / main.clientWidth) * unit, corner, torch);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    time += step;
    last = now;
    for (let i = 0; i < 3; i++) torch[i] += (goal[i] - torch[i]) * (1 - exp(-step * (i < 2 ? 7 : 3)));
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else {
      torch[2] = goal[2] = 0;
      draw();
    }
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    // As wide as the page. On a tall page it is larger than that, and the whale fills the upper part.
    unit = max(1e-3, (W / 1448) * 1.04, min(W / 800, H / 1300));
    // The right edge of the sheet stays on the right edge of the page. A narrow page cuts some water off there.
    const wide = W / unit;
    corner = [1448 - 100 * min(1, max(0, (1100 - wide) / 300)) - wide, 0];
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the skin looks soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(1900000 / max(1, W * H)));
    canvas.width = floor(W * ratio);
    canvas.height = floor(H * ratio);
    draw();
  }

  // Listens on the window, so the torch also shines under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    if (!visible || !rect.width) return;
    // The scene may be shown scaled, so go by its share of the box.
    const zoom = main.clientWidth / rect.width / unit;
    const inside = event.clientX >= rect.left && event.clientX <= rect.right && event.clientY >= rect.top && event.clientY <= rect.bottom;
    goal[2] = inside ? 1 : 0;
    if (!inside) return;
    goal[0] = (event.clientX - rect.left) * zoom + corner[0];
    goal[1] = (event.clientY - rect.top) * zoom + corner[1];
    // Switched on where the cursor is, not where it was last.
    if (torch[2] < 0.02) [torch[0], torch[1]] = goal;
  }
  function leave() {
    goal[2] = 0;
  }
  function lift(event: PointerEvent) {
    if (event.pointerType !== "mouse") leave();
  }

  const events = new AbortController();
  const { signal } = events;
  Promise.all(pictures.map((picture) => picture.decode())).then(
    () => {
      if (signal.aborted || gl.isContextLost()) return;
      paint = makePainter(gl, pictures);
      draw();
      canvas.style.opacity = "1";
    },
    () => {}, // a picture is missing: the plain water stays
  );
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerup", lift, options);
  window.addEventListener("pointercancel", leave, options);
  document.documentElement.addEventListener("pointerleave", leave, options);
  calm.addEventListener("change", play, options);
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
      paint = makePainter(gl, pictures);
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
