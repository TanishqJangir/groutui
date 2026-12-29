"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Deep water under a moving surface. Light falls in shafts, soft currents wind through the dark, and glowing
// particles ride along with them. The cursor is a faint light that wakes the particles near it.
// Anything inside sits on top.
export function DeepCurrent({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountOcean(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#010d15] ${className}`}>
      <div
        ref={sceneRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[url(/demo/deep-current/ocean.webp)] bg-cover bg-position-[72%_30%]"
      />
      {children}
    </div>
  );
}

const { exp, floor, max, min, sqrt } = Math;

const PICTURE = "/demo/deep-current/ocean.webp";
const SHEET = [1672, 941]; // the size of the picture, and the units everything is laid out in
const FOCUS = [0.72, 0.3]; // the part that stays in view when the page cuts the picture off, as in the class above
const PARTICLES = 620;
const START = 20; // seconds in, a moment with the light well spread

// What the water and the particles share, so that a particle moves with the water around it.
const WATER = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uUnit; // pixels to a unit
uniform vec2 uCorner; // where the top left corner of the page lies on the sheet
uniform float uTime;
uniform vec3 uLight; // where the light of the cursor is, and how bright
uniform vec2 uLook; // how far the view leans towards the cursor, -1 to 1

const vec2 MID = vec2(836., 470.);
const float ZOOM = .955; // shows a little less than the whole picture, so its edges have room to move

// The slow swell, in long waves that travel to the right. It dies out towards the surface.
vec2 swell(vec2 p) {
  return smoothstep(150., 440., p.y) * vec2(
    9. * sin(p.y * .006 + uTime * .23) + 5. * sin(p.x * .004 - uTime * .17),
    12. * sin(p.x * .0062 - uTime * .30) + 6. * sin(p.x * .0131 + p.y * .004 - uTime * .41));
}
float glow(vec2 p) {
  vec2 o = p - uLight.xy;
  return exp(-dot(o, o) / 42000.) * uLight.z;
}
`;

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const FRAG = `${WATER}
uniform sampler2D uOcean;
out vec4 colour;

const vec2 SUN = vec2(1375., -210.); // where the shafts in the picture meet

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

// Brightens or dims. What dims keeps its blue, so that white light never turns grey.
vec3 lift(vec3 c, float k) { return c * pow(vec3(max(k, .05)), k < 1. ? vec3(2.2, .85, .6) : vec3(1.)); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uUnit + uCorner;
  float t = uTime;

  // The currents at the bottom are close to us and lean more than the light far behind them.
  vec2 q = p - swell(p) - uLook * mix(5., 17., smoothstep(260., 800., p.y));

  // The surface, in perspective: its waves are larger and quicker right above us.
  float up = clamp((205. + 14. * sin(p.x * .005 + t * .13) - p.y) / 200., 0., 1.), top = smoothstep(.05, .6, up), glint = .45;
  if (up > 0.) {
    float z = 1. / (up + .42);
    vec2 s = vec2((p.x - 1150.) * .0062 * z, z * 4.2);
    vec2 wave = vec2(noise(s + vec2(t * .20, -t * .28)), noise(s + vec2(-t * .17, t * .25) + 11.)) - .5;
    wave += .45 * (vec2(noise(s * 2.3 + vec2(-t * .30, t * .34)), noise(s * 2.3 + vec2(t * .27, -t * .31) + 5.)) - .5);
    q -= wave * vec2(38., 15.) * top * (.35 + up);
    glint = noise(s * vec2(1.6, 2.4) + vec2(t * .30, t * .22));
  }

  vec3 c = texture(uOcean, (MID + (q - MID) * ZOOM) / (2. * MID)).rgb;
  c = lift(c, 1. + top * (glint - .45) * .65);

  // The shafts brighten and dim one by one as the waves above them pass.
  vec2 o = p - SUN;
  float a = atan(o.x, o.y);
  float shaft = .6 * noise(vec2(a * 13. + t * .045, t * .085)) + .4 * noise(vec2(a * 33. - t * .06, t * .12 + 5.));
  float lit = smoothstep(120., 260., p.y) * smoothstep(800., 260., p.y);
  c = lift(c, 1. + lit * (shaft - .5) * .95);
  c += vec3(.0, .042, .056) * lit * smoothstep(.45, .85, shaft) * exp(-pow((a + .32) / .42, 2.));

  // Light that runs along the currents, and faint clouds in the open water.
  float deep = smoothstep(330., 580., p.y);
  float run = noise(vec2(p.x * .0048 - t * .15, p.y * .006 + t * .03));
  c = lift(c, 1. + deep * (run - .45) * 1.1);
  float cloud = noise(p * .0032 + vec2(-t * .035, t * .02)) * noise(p * .0071 + vec2(-t * .05, -t * .025) + 8.);
  c += vec3(.0, .014, .020) * cloud;

  // The light of the cursor lifts what is there, and catches the haze.
  float beam = glow(p);
  if (beam > .003) c += beam * (c * .9 + vec3(.002, .050, .066) * (.35 + noise(p * .009 + vec2(-t * .10, t * .06))));

  // Fine grain, which also hides bands in the dark water.
  colour = vec4(c + (hash(gl_FragCoord.xy + fract(t) * 61.) - .5) * .014, 1.);
}`;

const PARTICLE_VERT = `${WATER}
out float vLight;
out float vBlur;

// The lines of the three brightest currents in the picture, seven points each.
const vec2 PATHS[21] = vec2[](
  vec2(60., 350.), vec2(180., 520.), vec2(335., 695.), vec2(500., 785.), vec2(620., 765.), vec2(760., 775.), vec2(900., 800.),
  vec2(690., 890.), vec2(880., 865.), vec2(1060., 820.), vec2(1250., 783.), vec2(1430., 705.), vec2(1570., 655.), vec2(1700., 600.),
  vec2(1270., 610.), vec2(1350., 545.), vec2(1430., 500.), vec2(1520., 452.), vec2(1590., 420.), vec2(1650., 385.), vec2(1710., 350.));

float rnd(int k) {
  uint n = uint(gl_VertexID * 9 + k);
  n = (n << 13) ^ n;
  n = n * (n * n * 15731u + 789221u) + 1376312589u;
  return float(n & 0x7fffffffu) / 2147483648.;
}
// A smooth line through the points of a path.
vec2 along(int path, float u) {
  float s = u * 6.;
  int i = min(int(s), 5);
  float f = s - float(i);
  vec2 a = PATHS[path * 7 + max(i - 1, 0)], b = PATHS[path * 7 + i], c = PATHS[path * 7 + i + 1], d = PATHS[path * 7 + min(i + 2, 6)];
  return .5 * (2. * b + f * (c - a + f * (2. * a - 5. * b + 4. * c - d + f * (3. * (b - c) + d - a))));
}

void main() {
  float t = uTime, near = rnd(0), phase = rnd(1) * 6.283, fade;
  vec2 p;
  vec2 stray = vec2(sin(t * .13 + phase), sin(t * .17 + phase * 2.3));
  if (gl_VertexID % 5 < 3) {
    // Carried by a current, most of them close to its line.
    int path = int[](0, 1, 1, 0, 2)[gl_VertexID / 5 % 5];
    float u = fract(rnd(2) + t * mix(.0035, .008, rnd(3)));
    float off = rnd(4) + rnd(5) + rnd(6) - 1.5;
    p = along(path, u) + vec2(30. * (rnd(7) - .5), off * abs(off) * 95. - 8.) + stray * 7.;
    fade = smoothstep(0., .1, u) * smoothstep(1., .9, u);
  } else {
    // Adrift in the open water, slowly rising.
    float x = fract(rnd(2) + t * mix(.0012, .0035, near)), y = fract(rnd(3) - t * mix(.001, .003, rnd(4)));
    p = vec2(mix(-60., 1732., x), mix(170., 990., y)) + stray * 16.;
    fade = smoothstep(0., .12, y) * smoothstep(0., .03, x) * smoothstep(1., .97, x) * .75;
  }
  // From the picture to the sheet, then along with the swell. The closest ones lean the most.
  p = MID + (p - MID) / ZOOM;
  p += swell(p) + uLook * mix(8., 34., near * near);

  float beam = glow(p), far = rnd(8);

  // Now and then one brightens, and slowly dims again.
  float flare = pow(.5 + .5 * sin(t * mix(.22, .5, far) + phase * 3.), 9.);
  vBlur = step(.965, near); // a few drift right past us, out of focus
  float size = mix(mix(.75, 2.1, near * far), 6., vBlur);
  vLight = fade * mix((.16 + .5 * far * far) * (1. + 1.9 * flare) + beam * 1.1, .05 + .10 * beam, vBlur);
  // Too small for the screen: a dimmer dot, not a flickering one.
  float pixels = size * uUnit;
  vLight *= min(1., pixels * pixels / .5);
  gl_PointSize = max(pixels, .7) * mix(13., 3., vBlur);
  vec2 at = (p - uCorner) * uUnit / uRes;
  gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.);
}`;

const PARTICLE_FRAG = `#version 300 es
precision highp float;
in float vLight;
in float vBlur;
out vec4 colour;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  float core = exp(-d * d * 75.), halo = .13 * exp(-d * d * 7.) * smoothstep(1., .6, d);
  vec3 sharp = vec3(.55, 1., 1.) * core + vec3(.05, .72, .85) * halo;
  vec3 soft = vec3(.12, .75, .88) * smoothstep(1., .1, d);
  colour = vec4(mix(sharp, soft, vBlur) * vLight, 1.);
}`;

type Frame = { time: number; unit: number; corner: number[]; light: number[]; look: number[] };

function makeProgram(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) || "DeepCurrent: shader failed");
  const [res, unit, corner, time, light, look] = ["uRes", "uUnit", "uCorner", "uTime", "uLight", "uLook"].map((name) =>
    gl.getUniformLocation(program, name),
  );
  return (frame: Frame) => {
    gl.useProgram(program);
    gl.uniform2f(res, gl.canvas.width, gl.canvas.height);
    gl.uniform1f(unit, frame.unit);
    gl.uniform2fv(corner, frame.corner);
    gl.uniform1f(time, frame.time);
    gl.uniform3fv(light, frame.light);
    gl.uniform2fv(look, frame.look);
  };
}

function makePainter(gl: WebGL2RenderingContext, picture: HTMLImageElement) {
  const water = makeProgram(gl, VERT, FRAG);
  const particles = makeProgram(gl, PARTICLE_VERT, PARTICLE_FRAG);
  gl.bindVertexArray(gl.createVertexArray());
  gl.blendFunc(gl.ONE, gl.ONE);

  // The only texture, so it stays in the first slot, where the shader looks by default.
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.MIRRORED_REPEAT);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, picture);
  gl.generateMipmap(gl.TEXTURE_2D);

  return (frame: Frame) => {
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    gl.disable(gl.BLEND);
    water(frame);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND);
    particles(frame);
    gl.drawArrays(gl.POINTS, 0, PARTICLES);
  };
}

function mountOcean(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.2s";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the still picture stays
  main.append(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const picture = new Image();
  picture.src = PICTURE;
  let paint: ReturnType<typeof makePainter> | null = null;
  let time = START,
    last = 0,
    raf = 0,
    unit = 1, // CSS pixels to a unit
    visible = false;
  let corner = [0, 0];
  // Where the cursor is and how bright its light, and the light itself. It follows in two steps,
  // so that it sets off as softly as it arrives.
  const goal = [0, 0, 0],
    lead = [0, 0, 0],
    light = [0, 0, 0];
  const lean = [0, 0],
    look = [0, 0];

  function draw() {
    if (!canvas.width || !canvas.height) return;
    paint?.({ time, unit: (canvas.width / main.clientWidth) * unit, corner, light, look });
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.1, (now - last) / 1000) : 0;
    time += step;
    last = now;
    for (let i = 0; i < 3; i++) {
      const ease = 1 - exp(-step * (i < 2 ? 7 : 3.5));
      lead[i] += (goal[i] - lead[i]) * ease;
      light[i] += (lead[i] - light[i]) * ease;
    }
    for (let i = 0; i < 2; i++) look[i] += (lean[i] - look[i]) * (1 - exp(-step * 1.4));
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else {
      goal[2] = lead[2] = light[2] = 0;
      draw();
    }
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    unit = max(1e-3, W / SHEET[0], H / SHEET[1]);
    corner = [(SHEET[0] - W / unit) * FOCUS[0], (SHEET[1] - H / unit) * FOCUS[1]];
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the scene looks soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2300000 / max(1, W * H)));
    canvas.width = floor(W * ratio);
    canvas.height = floor(H * ratio);
    draw();
  }

  // Listens on the window, so the light also reaches under links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    if (!visible || !rect.width) return;
    // The scene may be shown scaled, so go by its share of the box.
    const x = (event.clientX - rect.left) / rect.width,
      y = (event.clientY - rect.top) / rect.height;
    if (x < 0 || x > 1 || y < 0 || y > 1) return leave();
    goal[0] = (x * main.clientWidth) / unit + corner[0];
    goal[1] = (y * main.clientHeight) / unit + corner[1];
    goal[2] = 1;
    lean[0] = 1 - 2 * x;
    lean[1] = 1 - 2 * y;
    // Lit where the cursor is, not where it was last.
    if (light[2] < 0.02) for (const spot of [lead, light]) [spot[0], spot[1]] = goal;
  }
  function leave() {
    goal[2] = lean[0] = lean[1] = 0;
  }
  function lift(event: PointerEvent) {
    if (event.pointerType !== "mouse") leave();
  }

  const events = new AbortController();
  const { signal } = events;
  picture.decode().then(
    () => {
      if (signal.aborted || gl.isContextLost()) return;
      paint = makePainter(gl, picture);
      draw();
      canvas.style.opacity = "1";
    },
    () => {}, // the picture is missing: the plain dark water stays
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
      paint = makePainter(gl, picture);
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
