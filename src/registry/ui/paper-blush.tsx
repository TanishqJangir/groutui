"use client";

import { useEffect, useRef, type ReactNode } from "react";

const PIGMENTS = ["#ff8a00", "#ff3a2f", "#ff2f92", "#4a3dff"];

// A sheet of white paper cut into petals. Only their undersides are painted, so the colour itself is never seen, just the
// light it throws back onto the white. In dark mode the lamp goes out and the paint glows. Your page goes inside it.
export function PaperBlush({
  colors = PIGMENTS,
  className = "h-96",
  children,
}: {
  colors?: string[];
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<ReturnType<typeof mountSheet>>(undefined);
  const paint = colors.join("|");

  useEffect(() => {
    const sheet = mountSheet(sceneRef.current!);
    sheetRef.current = sheet;
    return () => sheet?.stop();
  }, []);
  useEffect(() => sheetRef.current?.repaint(paint.split("|")), [paint]);

  // light-dark() follows the page's color-scheme. The scene reads this same background to know which one it is.
  return (
    <div
      style={{ backgroundColor: "light-dark(#ededef, #1d1d26)", color: "light-dark(#17161c, #f6f3f4)" }}
      className={`relative isolate w-full overflow-clip ${className}`}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div ref={sceneRef} className="sticky top-0 h-full max-h-dvh" />
      </div>
      {children}
    </div>
  );
}

// Shared by all three programs. Lengths are in CSS pixels, light is linear.
const HEAD = `#version 300 es
precision highp float;
uniform vec2 uPage;
uniform float uRatio; // canvas pixels to a CSS pixel
uniform float uNight; // 0 with the lamp on, 1 in the dark
uniform sampler2D uLight;
const vec3 LAMP = normalize(vec3(-.62, -.5, .62));

vec3 ambient() { return mix(vec3(.46, .468, .5), vec3(.007, .0075, .015), uNight); }
vec3 lamp() { return mix(vec3(.72, .695, .66), vec3(.016, .018, .031), uNight); }

// A petal is an egg, a little narrower at the tip, with its foot cut off by the hinge.
const float MIDDLE = .45; // of its length
float egg(float t) { return 1. - .24 * t; }
// Half the width, from the hinge (0) to the tip (1).
float halfWidth(float t) {
  t = (t - MIDDLE) / (1. - MIDDLE);
  return sqrt(max(0., 1. - t * t)) * egg(t);
}
// How far a point on the flat petal is from its cut edge, above 0 on the paper.
float onPetal(float u, float v, vec2 size) {
  float along = (1. - MIDDLE) * size.x, t = (u - MIDDLE * size.x) / along, wide = size.y * egg(clamp(t, -1., 1.));
  vec2 q = vec2(t, v / wide);
  float k = max(length(q), 1e-3);
  return (1. - k) * k / length(q / vec2(along, wide) + 1e-6);
}`;


const DEVELOP = `float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z) - .5;
}
// Light to screen. Bright colours are held just below white by scaling, so they keep their hue.
vec3 develop(vec3 c) {
  vec2 at = vec2(gl_FragCoord.x, uPage.y * uRatio - gl_FragCoord.y) / (uPage * uRatio);
  c *= 1.03 - .13 * smoothstep(.1, 1.5, dot(at, vec2(.8, .9))); // the lamp is at the top left
  // Lower in the dark, so that light text stays readable on the glow.
  float top = max(c.r, max(c.g, c.b)), knee = mix(.85, .64, uNight);
  if (top > knee) c *= (knee + .15 * (1. - exp((knee - top) * 6.))) / top;
  c = pow(c, vec3(1. / 2.2));
  return c + grain(gl_FragCoord.xy) * .014;
}`;

// One quad to a petal. "p" is where a point lies from the hinge: along the petal, then across it.
const PETAL_VERT = `${HEAD}
layout(location = 0) in vec4 aPlace; // hinge, length, half width
layout(location = 1) in vec2 aDir;
layout(location = 2) in vec3 aPigment;
layout(location = 3) in float aOpen; // how far the tip has curled up, in radians
uniform bool uCast;
out vec2 p;
flat out vec4 vBox;
flat out vec2 vSize;
flat out vec3 vLamp; // seen from the petal
flat out float vOpen;
flat out vec3 vPigment;
flat out vec3 vCaught;
void main() {
  vSize = aPlace.zw;
  vOpen = max(aOpen, .035);
  vPigment = aPigment;
  vec2 side = vec2(-aDir.y, aDir.x);
  vLamp = vec3(dot(LAMP.xy, aDir), dot(LAMP.xy, side), LAMP.z);
  float high = vSize.x * (1. - cos(vOpen)) / vOpen, tip = vSize.x * sin(vOpen) / vOpen;
  float far = 2.4 * high + 6.;
  vBox = uCast ? vec4(-1.4 * high - 6., -vSize.y - far, tip + far, vSize.y + far) : vec4(0., -vSize.y * 1.1 - 2., tip + 2., vSize.y * 1.1 + 2.);
  p = mix(vBox.xy, vBox.zw, vec2(gl_VertexID & 1, gl_VertexID >> 1));
  // What the petal behind throws onto the hinge of this one.
  vec2 behind = (aPlace.xy - aDir * 5.) / uPage;
  vCaught = uCast ? vec3(0.) : textureLod(uLight, vec2(behind.x, 1. - behind.y), 0.).rgb;
  vec2 at = (aPlace.xy + aDir * p.x + side * p.y) / uPage;
  gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0., 1.);
}`;

const PETAL_IN = `in vec2 p;
flat in vec4 vBox;
flat in vec2 vSize;
flat in vec3 vLamp;
flat in float vOpen;
flat in vec3 vPigment;
flat in vec3 vCaught;
out vec4 colour;`;

// What a petal does to the paper around it: the colour it throws there (rgb, added up) and the lamplight it lets past
// (alpha, multiplied). A petal is an arc of a circle, flat at the hinge, so both can be worked out exactly or nearly so.
const CAST_FRAG = `${HEAD}
${PETAL_IN}
void main() {
  float bend = vOpen / vSize.x, radius = 1. / bend, shade = 0.;
  // Where the ray to the lamp meets the circle, and whether there is paper there.
  float a = dot(vLamp.xz, vLamp.xz), b = p.x * vLamp.x - radius * vLamp.z, d = b * b - a * p.x * p.x;
  if (d > 0.) for (float way = -1.; way < 2.; way += 2.) {
    float t = (-b + way * sqrt(d)) / a, turn = atan(p.x + t * vLamp.x, radius - t * vLamp.z);
    if (t < 0. || turn < 0. || turn > vOpen * 1.1) continue;
    float soft = .6 + t * .14; // the higher the paper, the softer its shadow
    shade = max(shade, smoothstep(-soft, soft, onPetal(turn * radius, p.y + t * vLamp.y, vSize)));
  }
  // The painted side in six strips, each a small disc that shines on the paper.
  vec3 glow = vec3(0.);
  for (float i = .5; i < 6.; i++) {
    float turn = vOpen * i / 6., wide = halfWidth(i / 6.) * vSize.y, area = wide * vSize.x / 3.;
    vec3 from = vec3(sin(turn) * radius, clamp(p.y, -wide * .6, wide * .6), (1. - cos(turn)) * radius);
    vec3 faces = vec3(sin(turn), 0., -cos(turn)), ray = vec3(p, 0.) - from;
    float r2 = dot(ray, ray) + 1.;
    float lit = mix(.32 + 1.25 * max(0., dot(faces, vLamp)), .62, uNight);
    glow += lit * max(0., dot(faces, ray)) * from.z / r2 * area / (3.1416 * r2 + area);
  }
  // Fades out before the edge of the quad.
  vec2 middle = (vBox.xy + vBox.zw) * .5, off = abs(p - middle) / (vBox.zw - middle);
  glow *= smoothstep(1., .55, off.x) * smoothstep(1., .55, off.y);
  colour = vec4(vPigment * glow * 6.5, 1. - .92 * shade);
}`;

const SHEET_VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const SHEET_FRAG = `${HEAD}
${DEVELOP}
out vec4 colour;
void main() {
  vec4 light = texelFetch(uLight, ivec2(gl_FragCoord.xy), 0);
  // The paper that throws the colour also hides some of the white sky, so the colour stays clean.
  float hidden = 1. - exp(-1.5 * max(light.r, max(light.g, light.b)));
  colour = vec4(develop(.93 * (ambient() * (1. - .8 * hidden) + lamp() * LAMP.z * light.a * (1. - .35 * hidden) + light.rgb)), 1.);
}`;

// The white side of a petal, seen from straight above.
const PETAL_FRAG = `${HEAD}
${DEVELOP}
${PETAL_IN}
void main() {
  float bend = vOpen / vSize.x, across = p.x * bend;
  if (across > sin(vOpen)) discard;
  float turn = asin(across), edge = onPetal(turn / bend, p.y, vSize);
  vec3 up = vec3(-across, 0., cos(turn));
  float facing = dot(up, vLamp);
  vec3 c = .93 * (ambient() * (.62 + .38 * up.z) + lamp() * max(0., facing));
  c += vCaught * .55 * up.z * exp(-3. * p.x / vSize.x);
  // Paper is thin: a lamp behind it brings a little of the paint through.
  c += vPigment * mix(.34 * max(0., -facing) + .05 * turn, .015 + .1 * turn * turn, uNight);
  // The cut edge catches the colour below it.
  c += vPigment * mix(.16, .3, uNight) * smoothstep(2., 0., edge) * smoothstep(.1, .8, vOpen);
  colour = vec4(develop(c), clamp(edge * uRatio * mix(1., up.z, .6) + .5, 0., 1.));
}`;

const PER_PETAL = 9; // numbers that stay the same: hinge, length, half width, direction, pigment

function makePainter(gl: WebGL2RenderingContext) {
  function build(vert: string, frag: string) {
    const program = gl.createProgram();
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vert],
      [gl.FRAGMENT_SHADER, frag],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error(gl.getProgramInfoLog(program) ?? "PaperBlush: shader failed");
    const at = (name: string) => gl.getUniformLocation(program, name);
    const [page, ratio, night, cast] = ["uPage", "uRatio", "uNight", "uCast"].map(at);
    return (scene: Scene, casts = false) => {
      gl.useProgram(program);
      gl.uniform2f(page, scene.width, scene.height);
      gl.uniform1f(ratio, scene.ratio);
      gl.uniform1f(night, scene.night);
      gl.uniform1i(cast, +casts);
    };
  }
  const cast = build(PETAL_VERT, CAST_FRAG),
    sheet = build(SHEET_VERT, SHEET_FRAG),
    petal = build(PETAL_VERT, PETAL_FRAG);

  const petals = gl.createVertexArray();
  gl.bindVertexArray(petals);
  const fixed = gl.createBuffer(),
    opening = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, fixed);
  for (const [slot, count, from] of [
    [0, 4, 0],
    [1, 2, 4],
    [2, 3, 6],
  ]) {
    gl.enableVertexAttribArray(slot);
    gl.vertexAttribPointer(slot, count, gl.FLOAT, false, PER_PETAL * 4, from * 4);
    gl.vertexAttribDivisor(slot, 1);
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, opening);
  gl.enableVertexAttribArray(3);
  gl.vertexAttribPointer(3, 1, gl.FLOAT, false, 0, 0);
  gl.vertexAttribDivisor(3, 1);

  // Soft light needs finer steps than 8 bits. Where a browser cannot draw to those, 8 bits still work, with faint bands.
  const fine = gl.getExtension("EXT_color_buffer_float") || gl.getExtension("EXT_color_buffer_half_float");
  const light = gl.createTexture(),
    buffer = gl.createFramebuffer();
  gl.bindTexture(gl.TEXTURE_2D, light);
  for (const [name, value] of [
    [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
    [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
    [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
    [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
  ])
    gl.texParameteri(gl.TEXTURE_2D, name, value);
  gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, light, 0);
  gl.clearColor(0, 0, 0, 1);

  return {
    lay(places: Float32Array) {
      const { width, height } = gl.canvas;
      if (fine) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, width, height, 0, gl.RGBA, gl.HALF_FLOAT, null);
      else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindBuffer(gl.ARRAY_BUFFER, fixed);
      gl.bufferData(gl.ARRAY_BUFFER, places, gl.STATIC_DRAW);
    },
    draw(scene: Scene, open: Float32Array) {
      gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
      gl.bindVertexArray(petals);
      gl.bindBuffer(gl.ARRAY_BUFFER, opening);
      gl.bufferData(gl.ARRAY_BUFFER, open, gl.DYNAMIC_DRAW);

      gl.bindTexture(gl.TEXTURE_2D, null); // it cannot be read while it is drawn to
      gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.SRC_ALPHA);
      cast(scene, true);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, open.length);

      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, light);
      gl.disable(gl.BLEND);
      sheet(scene);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE);
      petal(scene);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, open.length);
    },
  };
}

type Scene = { width: number; height: number; ratio: number; night: number };
type Petal = { x: number; y: number; dirX: number; dirY: number; far: number; angle: number };

// Any CSS colour as red, green and blue from 0 to 1, in linear light.
function readColour(css: string) {
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  pen.fillStyle = css;
  pen.fillRect(0, 0, 1, 1);
  return [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((part) => (part / 255) ** 2.2);
}
const smooth = (from: number, to: number, value: number) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

function mountSheet(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the plain paper stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const scene: Scene = { width: 0, height: 0, ratio: 1, night: 0 };
  let painter: ReturnType<typeof makePainter> | null = makePainter(gl);
  let pigments = PIGMENTS.map(readColour);
  let petals: Petal[] = [];
  let places = new Float32Array(),
    open = new Float32Array(),
    speed = new Float32Array();
  let unit = 1, // the size of the petals
    time = 0,
    last = 0,
    raf = 0,
    dark = 0,
    visible = false;
  // The path of the cursor since the last frame, and the rings that clicks have started.
  const hand = { x: 0, y: 0, fromX: 0, fromY: 0, known: false };
  let rings: { x: number; y: number; age: number }[] = [];

  // The petals sit like the seeds of a sunflower, each turned a golden angle from the one before.
  function lay() {
    const { width: W, height: H } = scene;
    unit = Math.min(112, Math.max(46, Math.sqrt(W * H) * 0.074));
    // The heart lies just under the bottom edge.
    const midX = W / 2,
      midY = H * 1.04;
    const edge = Math.hypot(Math.max(midX, W - midX), Math.max(midY, H - midY));
    const fixed: number[] = [];
    petals = [];
    for (let n = 1; ; n++) {
      const far = unit * 0.476 * n ** 0.56;
      if (far > edge + unit) break;
      const angle = n * Math.PI * (3 - Math.sqrt(5));
      const dirX = Math.cos(angle),
        dirY = Math.sin(angle);
      const x = midX + dirX * far,
        y = midY + dirY * far;
      const long = unit * 0.7 * n ** 0.06 * Math.min(1, 0.45 + far / (unit * 8));
      if (x < -2 * long || y < -2 * long || x > W + 2 * long || y > H + 2 * long) continue;
      petals.push({ x, y, dirX, dirY, far, angle: Math.atan2(dirY, dirX) });
      // From one pigment to the next, from the heart outwards.
      const shade = Math.min(0.9999, (far / edge) * 1.05) * (pigments.length - 1),
        i = Math.floor(shade);
      const next = pigments[Math.min(i + 1, pigments.length - 1)];
      fixed.push(x, y, long, long * 0.5, dirX, dirY, ...pigments[i].map((part, k) => part + (next[k] - part) * (shade - i)));
    }
    places = new Float32Array(fixed);
    open = new Float32Array(petals.map(goal));
    speed = new Float32Array(petals.length);
    painter?.lay(places);
  }

  // How far a petal would open by itself: slow waves that roll outwards, not quite as rings.
  function goal({ x, y, far, angle }: Petal) {
    const t = calm.matches ? 9 : time;
    const phase = (far / unit) * 0.62 - t * 0.42 + 1.5 * Math.sin(angle * 2 + t * 0.06) + 0.7 * Math.sin((x - y * 1.6) / unit / 3 + t * 0.17);
    const wave = smooth(-0.35, 0.95, Math.sin(phase));
    // At the start they open from the heart outwards.
    const begun = calm.matches ? 1 : smooth(0, 1.6, t * 1.1 - far / unit / 7);
    let lift = 0.08 + 1.02 * wave * begun;
    for (const ring of rings) {
      const off = (Math.hypot(x - ring.x, y - ring.y) - ring.age * unit * 6) / (unit * 1.3);
      lift += 1.3 * Math.exp(-off * off - ring.age * 0.7);
    }
    return Math.min(1.35, lift);
  }

  function move(step: number) {
    for (const ring of rings) ring.age += step;
    rings = rings.filter((ring) => ring.age < 4);
    const alongX = hand.x - hand.fromX,
      alongY = hand.y - hand.fromY;
    const path = Math.hypot(alongX, alongY),
      reach = unit * 1.5;
    petals.forEach((petal, i) => {
      if (path > 0.5) {
        // A hand brushing over the sheet: against the petals it lifts them, with them it smooths them down.
        const midX = petal.x + petal.dirX * unit * 0.35 - hand.fromX,
          midY = petal.y + petal.dirY * unit * 0.35 - hand.fromY;
        const t = Math.min(1, Math.max(0, (midX * alongX + midY * alongY) / (path * path)));
        const away = Math.hypot(midX - alongX * t, midY - alongY * t) / reach;
        if (away < 1) {
          const against = -(petal.dirX * alongX + petal.dirY * alongY) / path;
          speed[i] += (1 - away * away) ** 2 * Math.min(1, path / unit) * (4 + 7 * against);
        }
      }
      // A loose spring, so a petal that was touched sways a little before it settles.
      speed[i] += ((goal(petal) - open[i]) * 20 - speed[i] * 3.6) * step;
      open[i] += speed[i] * step;
      if (open[i] < 0.03 || open[i] > 1.5) {
        open[i] = Math.min(1.5, Math.max(0.03, open[i]));
        speed[i] *= -0.25;
      }
    });
    hand.fromX = hand.x;
    hand.fromY = hand.y;
  }
  function draw() {
    if (canvas.width && canvas.height) painter?.draw(scene, open);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += step;
    scene.night += (dark - scene.night) * (1 - Math.exp(-step * 5));
    move(step);
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else still();
  }
  function still() {
    if (!calm.matches) return;
    rings = [];
    scene.night = dark;
    open = new Float32Array(petals.map(goal));
    draw();
  }
  function size() {
    scene.width = main.clientWidth;
    scene.height = main.clientHeight;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the cut edges look soft.
    scene.ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(2600000 / Math.max(1, scene.width * scene.height)));
    canvas.width = Math.round(scene.width * scene.ratio);
    canvas.height = Math.round(scene.height * scene.ratio);
    lay();
    draw();
  }

  // Listens on the window, so the paper also answers under links and text.
  function touch(event: PointerEvent) {
    const pressed = event.type === "pointerdown";
    if (!visible || calm.matches || (!pressed && event.pointerType === "touch")) return;
    const rect = main.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    if (x < 0 || y < 0 || x > rect.width || y > rect.height) {
      hand.known = false;
      return;
    }
    if (pressed) rings = [...rings.slice(-3), { x, y, age: 0 }];
    // It starts where it comes in, not where it was last.
    if (!hand.known || pressed) [hand.fromX, hand.fromY] = [x, y];
    [hand.x, hand.y, hand.known] = [x, y, true];
  }
  function relight() {
    dark = readColour(getComputedStyle(main.parentElement!.parentElement!).backgroundColor)[1] < 0.2 ? 1 : 0;
    still();
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", touch, options);
  window.addEventListener("pointerdown", touch, options);
  document.documentElement.addEventListener("pointerleave", () => (hand.known = false), options);
  matchMedia("(prefers-color-scheme: dark)").addEventListener("change", relight, options);
  // A page that fades its colours has the new background only when the fade is over.
  const page = main.parentElement!.parentElement!;
  page.addEventListener("transitionend", (event) => event.target === page && relight(), options);
  calm.addEventListener("change", play, options);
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
      painter.lay(places);
      draw();
    },
    { signal },
  );
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(relight);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  relight();
  scene.night = dark; // the first picture has the right light, only a later switch fades
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(main);
  const resized = new ResizeObserver(size);
  resized.observe(main);

  function repaint(colours: string[]) {
    pigments = colours.map(readColour);
    lay();
    draw();
  }
  const stop = () => {
    cancelAnimationFrame(raf);
    events.abort();
    seen.disconnect();
    theme.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
  return { repaint, stop };
}
