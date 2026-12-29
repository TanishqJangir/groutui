"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A living flower of fine golden dust. Its petals are curved surfaces that unfold, breathe and sway each in its own time,
// while the dust flows along them and comes loose at the tips. Anything inside sits on top.
export function EmberLotus({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountLotus(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#08060b] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { sin, cos, sqrt, exp, max, min, round, hypot, PI } = Math;

// What is drawn, as the shaders know it.
const DARK = 0,
  SKIN = 1,
  PETAL = 2,
  STAMEN = 3,
  STEM = 4,
  POLLEN = 5;

const VERT = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform float uTime;
uniform float uAge; // how long it has been opening, in seconds
uniform vec3 uView; // the size of the flower and where its heart is, in heights of the scene from the middle
uniform vec2 uLook; // how far the view is turned, sideways and up
uniform int uKind;
uniform vec4 uShape; // which way the petal points, how far it leans out, its length and its width
uniform vec4 uHabit; // its own number, how much the tip curls out, its twist, and when it opens
in vec4 aDot;
out vec3 vColour;
out float vSoft;
out float vAlpha;
const float TAU = 6.2831853, AWAY = 4.6;

vec3 turnY(vec3 p, float a) { return vec3(p.x * cos(a) + p.z * sin(a), p.y, p.z * cos(a) - p.x * sin(a)); }
vec3 turnX(vec3 p, float a) { return vec3(p.x, p.y * cos(a) - p.z * sin(a), p.z * cos(a) + p.y * sin(a)); }
vec3 look(vec3 p) { return turnX(turnY(p, uLook.x), uLook.y); }
vec2 lean(float a) { return vec2(sin(a), cos(a)); }
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
// Smooth and never quite repeating, from -1 to 1.
float drift(float x) { return .5 * sin(x) + .3 * sin(x * 1.73 + 1.3) + .2 * sin(x * 2.91 + 4.1); }

// A spot on the petal: s runs from the heart to the tip, t from one edge to the other.
vec3 petal(float s, float t) {
  float own = uHabit.x;
  // Whatever moves the petal starts at the heart and reaches the tip later.
  float time = uTime - s * 1.7;
  float open = clamp((uAge - uHabit.w - s * 1.3) / 6., 0., 1.);
  open = 1. - pow(1. - open, 3.);
  float out_ = mix(.1 + .2 * uShape.y, uShape.y, open) + .07 * drift(time * .31 + own * 9.) + .03 * drift(time * .67 + own * 23.);
  float curl = uHabit.y * mix(-.6, 1., open) + .1 * drift(time * .23 + own * 31.) * s;

  // The middle line bulges outwards, comes up, and bends at the tip.
  vec2 b = lean(out_ + .62) * .36, c = lean(out_ - .16) * .78, d = lean(out_ + curl);
  float q = 1. - s;
  vec2 line = 3. * q * q * s * b + 3. * q * s * s * c + s * s * s * d;
  vec2 way = normalize(q * q * b + 2. * q * s * (c - b) + s * s * (d - c));
  vec3 up = vec3(0., way.x, -way.y);

  // No two petals have the same outline, nor the same left and right side.
  float low = .8 + .25 * hash(own + 1.), high = .74 + .24 * hash(own + 2.), top = low / (low + high);
  float wide = uShape.w * pow(s, low) * pow(q, high) / (pow(top, low) * pow(1. - top, high)) * mix(.62, 1., open);
  wide *= 1. + .09 * t * sin(s * 5. + own * 40.) + .035 * sin(s * 13. + own * 70. + sign(t) * 2.) * abs(t);
  float turn = uHabit.z * s + .07 * s * drift(time * .4 + own * 51.);
  vec3 side = vec3(cos(turn), 0., 0.) + up * sin(turn);

  vec3 p = vec3(0., line.y, line.x) * uShape.z + side * wide * t;
  p.x += (hash(own + 3.) - .5) * .34 * s * s;
  // A bowl with a crease down the middle, and an edge that ripples like cloth.
  float bend = wide * t * t * mix(.62, .12, s) - .035 * exp(-t * t * 26.) * sin(s * 3.14);
  bend += t * t * s * (.05 * sin(s * 8. + own * 60. + t * 1.6 + uTime * .22) + .025 * sin(s * 15. - t * 3. + own * 17. - uTime * .31));
  p += up * bend;
  // A very soft breeze, felt most at the tip.
  p += s * s * .035 * vec3(drift(time * .53 + own * 13.), .6 * drift(time * .47 + own * 27.), drift(time * .39 + own * 41.));
  return turnY(p, uShape.x);
}

void main() {
  vec3 peach = vec3(.72, .36, .25), champagne = vec3(.98, .68, .4), ivory = vec3(1., .86, .67);
  vec3 at;
  float wide = .004, light = 1.;
  vSoft = .5;
  vAlpha = 0.;
  vColour = champagne;

  if (uKind == ${DARK}) {
    gl_Position = vec4(aDot.xy, 0., 1.);
    return;
  }
  if (uKind == ${POLLEN}) {
    // aDot: where on the screen, how near, and how bright.
    float near = aDot.z;
    vSoft = mix(.45, 1., near * near);
    vColour = mix(peach, ivory, fract(near * 7.)) * aDot.w * mix(.75, .3, near * near);
    gl_PointSize = max(1.6, mix(.0022, .0095, near * near) * uRes.y) * 2.;
    gl_Position = vec4(aDot.xy * 2. * vec2(uRes.y / uRes.x, 1.), 0., 1.);
    return;
  }
  if (uKind == ${SKIN} || uKind == ${PETAL}) {
    float s = aDot.x, t = aDot.y, random = aDot.z, other = aDot.w, own = uHabit.x;
    float loose = 0., fade = 1.;
    if (uKind == ${PETAL}) {
      // The dust flows from the heart to the tip, each grain at its own speed.
      s = fract(s + uTime * (.004 + .011 * hash(other * 91.)));
      fade = smoothstep(0., .08, s) * smoothstep(1., .965, s);
      if (random > .993) { // and some of it comes off there
        float life = fract(other * 17. + uTime * (.03 + .025 * hash(other * 33.)));
        s = min(.99, .7 + life * .8);
        t *= mix(1., .6, life);
        loose = max(0., life - .3625) / .6375;
        fade = smoothstep(0., .15, life) * smoothstep(1., .35, loose);
      }
    }
    float a = clamp(s, .015, .985);
    vec3 p = petal(a, t), along = petal(a + .012, t) - p, across = petal(a, t + .03) - p;
    vec3 face = look(normalize(cross(along, across) + 1e-7));
    if (face.z < 0.) face = -face;
    // Light from the upper left, and a shine where the surface turns away from the eye. This gives the petal its shape.
    float lit = pow(max(0., dot(face, normalize(vec3(-.55, .75, .5)))), 1.4);
    float rim = pow(1. - face.z, 2.6);
    float edge = smoothstep(.72, 1., abs(t));
    float heart = exp(-s * 5.);
    at = p;
    if (uKind == ${SKIN}) {
      // A thin dark veil, so that near petals stand out from the ones behind them.
      vAlpha = mix(.92, .8, s) * (1. - .75 * smoothstep(.78, 1., abs(t))) * smoothstep(1., .93, s);
      vColour = (vec3(.03, .02, .028) + peach * (.085 * lit + .06 * rim + .09 * heart)) * vAlpha;
    } else {
      // Faint veins that wander, and patches where the dust lies thicker.
      float veins = pow(.5 + .5 * cos(t * (17. + 5. * hash(own)) * (1. - .25 * s) + 1.6 * sin(s * 4. + own * 20.)), 3.);
      float patches = .5 + .5 * sin(s * 7. + own * 30. + 2. * sin(t * 3. + own * 11.)) * sin(t * 5. - s * 4. + own * 50.);
      // Now and then a highlight glides up one edge of one petal.
      float round_ = uTime / (11. + 6. * hash(own + 5.)) + hash(own + 6.), which = hash(floor(round_) + own * 3.) < .5 ? -1. : 1.;
      float glide = (s - fract(round_) * 2.6 + .2) / .1;
      float gleam = exp(-glide * glide) * smoothstep(.55, 1., t * which);

      light = .1 + .5 * lit + .22 * rim + .2 * veins * (1. - edge) + .2 * edge * (.4 + .8 * lit) + .16 * heart;
      light *= mix(.55, 1.1, patches) * mix(.55, 1., smoothstep(0., .4, s));
      light += .55 * gleam;
      // Each grain shimmers at its own pace.
      float shimmer = sin(uTime * (.5 + 1.6 * hash(other * 57.)) + other * 400.);
      light *= .82 + .18 * shimmer + 1.1 * step(.93, hash(other * 71.)) * pow(max(0., shimmer), 6.);
      vColour = mix(mix(peach, champagne, clamp(.15 + lit + .5 * edge, 0., 1.)), ivory, clamp(.75 * rim + .5 * lit * edge + gleam, 0., 1.));

      float size = hash(other * 23.);
      wide = .0012 + .0012 * size * size + .0028 * pow(size, 16.) + .0004 * edge;
      // The dust lies a little off the surface, more so at the edge.
      at += cross(normalize(along), normalize(across + 1e-7)) * (hash(other * 7.) - .5) * (.016 + .022 * edge);
      if (loose > 0.) {
        float n = other * 60.;
        at += loose * vec3(.75 * drift(n + loose * 2.) + .15, .4 + .3 * drift(n * 2.), .35 * drift(n * 3. + loose * 2.));
        wide = .0026;
        light = .6;
        vColour = champagne;
      }
      light *= fade;
    }
  } else if (uKind == ${STAMEN}) {
    // aDot: how far along, which one, and two random numbers. Past 1, it is dust on the anther.
    float s = min(aDot.x, 1.), n = aDot.y, tuft = step(1., aDot.x), grown = smoothstep(1., 6.5, uAge - s);
    float far = sqrt(hash(n)) * .34, tall = .3 + .2 * hash(n + 4.), time = uTime - s;
    float a = n * 2.4 + .5 * hash(n + 8.);
    vec3 end = vec3(sin(a) * far, tall, cos(a) * far) + .025 * vec3(drift(time * .6 + n), 0., drift(time * .5 + n * 3.));
    at = vec3(end.x * s * s, end.y * s * (1.25 - .25 * s), end.z * s * s) * mix(.55, 1., grown);
    float ring = aDot.z * TAU, off = sqrt(aDot.w), high = 2. * hash(aDot.z * 37. + aDot.w) - 1.;
    at += tuft * .019 * off * vec3(cos(ring), 1.5 * high, sin(ring)) + (1. - tuft) * .003 * vec3(cos(ring), 0., sin(ring));
    vColour = mix(champagne, ivory, tuft * .6);
    light = mix(.2 + .4 * s, .85, tuft) * (.85 + .15 * sin(uTime * (.6 + aDot.w) + aDot.z * 80.));
    wide = mix(.0016, .0025, tuft);
  } else {
    // The stem, from the heart down into the dark.
    float s = fract(aDot.x - uTime * .006), a = aDot.y * TAU;
    at = vec3(.16 * s * s + .03 * sin(s * 4.), -1.5 * s, -.1 * s) + .017 * (1. + aDot.w * .4) * vec3(cos(a), 0., sin(a));
    light = .5 * (.35 + .65 * smoothstep(.2, -1., cos(a))) * smoothstep(1., .25, s) * smoothstep(0., .1, s);
    vColour = peach;
    wide = .0014 + .0012 * aDot.z * aDot.z;
  }

  at = look(at);
  float near = AWAY / (AWAY - at.z);
  // Far dust is dimmer and finer. The nearest is large and out of focus.
  float depth = clamp(at.z * .5 + .5, 0., 1.);
  light *= mix(.4, 1.1, smoothstep(.05, .75, depth));
  float blur = smoothstep(.72, 1.1, at.z);
  vSoft = mix(.5, 1., blur);
  float pixels = wide * uView.x * 2.1 * uRes.y * near * (1. + .8 * blur);
  light /= 1. + 1.4 * blur;
  // Smaller than this a grain would flicker, so it gets dimmer instead.
  if (pixels < 1.3) { light *= pixels * pixels / 1.69; pixels = 1.3; }
  if (uKind != ${SKIN}) vColour *= light;
  gl_PointSize = light > .004 ? pixels * 2. : 0.;
  gl_Position = vec4((uView.yz + at.xy * uView.x * near) * 2. * vec2(uRes.y / uRes.x, 1.), 0., 1.);
}`;

const FRAG = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uRes;
uniform vec3 uView;
uniform int uKind;
in vec3 vColour;
in float vSoft;
in float vAlpha;
out vec4 colour;
void main() {
  // A little noise, so that the soft light shows no bands.
  float noise = (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  if (uKind == ${DARK}) {
    vec2 p = ((gl_FragCoord.xy - .5 * uRes) / uRes.y - uView.yz) / uView.x - vec2(0., .3);
    colour = vec4(vec3(.0314, .0235, .0431) + vec3(.05, .024, .017) * exp(-dot(p, p) * 1.1) + noise, 1.);
  } else if (uKind == ${SKIN}) {
    colour = vec4(vColour + noise, vAlpha);
  } else {
    float r = length(gl_PointCoord - .5) * 2.;
    colour = vec4(vColour * smoothstep(1., 1. - vSoft * 1.6, r) * (1. - .4 * r), 0.);
  }
}`;

function randomFrom(seed: number) {
  return () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}

// The petals in the order they are painted: the outer ones first, and of each layer the farthest first.
function makePetals() {
  const random = randomFrom(29);
  const between = (from: number, to: number) => from + (to - from) * random();
  const layer = (count: number, from: number, out: number, long: number, wide: number, wait: number) =>
    Array.from({ length: count }, (_, i) => {
      const way = from + ((i + between(-0.2, 0.2)) / count) * PI * 2; // 0 is towards you
      const lean = out + between(-0.13, 0.13);
      // Those towards you lie flatter, so that you look into the flower.
      const flat = max(0, 1.32 - lean) * max(0, cos(way)) ** 1.3;
      return {
        shape: [way, lean + flat, long * between(0.86, 1.12), wide * between(0.86, 1.16)],
        habit: [random(), between(-0.12, 0.42), between(-0.4, 0.4), wait + between(0, 0.9)],
      };
    }).sort((a, b) => cos(a.shape[0]) - cos(b.shape[0]));
  return [...layer(6, 0.35, 1.22, 1.16, 0.36, 0), ...layer(5, 0.9, 0.68, 1.04, 0.36, 0.6)];
}

const GRAINS = 20000;

type Range = [first: number, count: number];

// Four numbers for each corner and grain, and where each part starts in the list. They never change; the shader moves them.
function makeDust() {
  const random = randomFrom(7);
  const data: number[] = [];
  const range = (fill: () => void): Range => {
    const first = data.length / 4;
    fill();
    return [first, data.length / 4 - first];
  };
  return {
    cover: range(() => data.push(-1, -1, 0, 0, 3, -1, 0, 0, -1, 3, 0, 0)), // one triangle that covers the scene
    skin: range(() => {
      const along = 40,
        across = 18;
      for (let i = 0; i < along; i++)
        for (let k = 0; k < across; k++)
          for (const [x, y] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) data.push((i + x) / along, ((k + y) / across) * 2 - 1, 0, 0);
    }),
    // Scattered, never in rows. In random order, so that a small screen can draw only the first part of them.
    petal: range(() => {
      for (let n = 0; n < GRAINS; n++) {
        const kind = random();
        const side = random() < 0.5 ? -1 : 1;
        const across = kind < 0.72 ? random() * 2 - 1 : kind < 0.95 ? side * (1.01 - 0.4 * random() ** 2.2) : (random() - random()) * 0.09;
        data.push(random(), across, random(), random());
      }
    }),
    stamens: range(() => {
      for (let n = 0; n < 34; n++) {
        for (let i = 0; i < 46; i++) data.push(random() * 0.99, n, random(), random());
        for (let i = 0; i < 34; i++) data.push(1, n, random(), random());
      }
    }),
    stem: range(() => {
      for (let n = 0; n < 1500; n++) data.push(random(), random(), random(), random());
    }),
    data: new Float32Array(data),
  };
}

// Loose pollen, in heights of the scene from its middle. It rides slow air and the wind the cursor makes.
function makePollen(count: number) {
  const random = randomFrom(83);
  const data = new Float32Array(count * 4);
  const grains = Array.from({ length: count }, () => ({ x: 0, y: 0, vx: 0, vy: 0, near: 0, age: 0, life: 1, own: 0 }));
  type Grain = (typeof grains)[number];

  function start(grain: Grain, wide: number, [size, x, y]: number[]) {
    const angle = random() * PI * 2,
      far = size * (0.5 + 1.1 * random());
    const loose = random() < 0.3; // out in the open, not around the flower
    grain.x = loose ? (random() - 0.5) * wide : x + cos(angle) * far;
    grain.y = loose ? random() - 0.6 : y + size * 0.3 + sin(angle) * far * 0.8;
    grain.vx = grain.vy = grain.age = 0;
    grain.near = random() ** 1.7;
    grain.life = 9 + 12 * random();
    grain.own = random() * 100;
  }
  return {
    data,
    scatter(wide: number, view: number[]) {
      for (const grain of grains) {
        start(grain, wide, view);
        grain.age = random() * grain.life;
      }
    },
    move(step: number, time: number, wide: number, view: number[], cursor: number[], wind: number[]) {
      grains.forEach((grain, i) => {
        grain.age += step;
        if (grain.age > grain.life) start(grain, wide, view);
        const { own, near } = grain;
        const airX = 0.013 * sin(time * 0.21 + own + grain.y * 5) + 0.009 * sin(time * 0.37 + own * 2.3),
          airY = 0.013 + 0.01 * sin(time * 0.26 + own * 1.7 + grain.x * 4);
        const pace = (0.6 + near) * step;
        grain.vx += (airX - grain.vx) * 0.7 * step;
        grain.vy += (airY - grain.vy) * 0.7 * step;
        const dx = grain.x - cursor[0],
          dy = grain.y - cursor[1];
        const close = exp(-(dx * dx + dy * dy) / 0.022);
        const long = hypot(dx, dy) + 0.02;
        grain.vx += close * (wind[0] * 0.5 + (0.05 * dx) / long) * step;
        grain.vy += close * (wind[1] * 0.5 + (0.05 * dy) / long) * step;
        grain.x += grain.vx * pace;
        grain.y += grain.vy * pace;
        const share = grain.age / grain.life;
        data.set([grain.x, grain.y, near, sin(share * PI) ** 1.5 * (0.8 + 0.2 * sin(time * (0.6 + near) + own))], i * 4);
      });
    },
  };
}

type Pollen = ReturnType<typeof makePollen>;
type Frame = { time: number; age: number; look: number[]; view: number[]; pollen: Pollen; share: number };

// On a wide scene the flower stands right of the middle, which leaves the left for content. On a narrow one it sits low
// in the middle, and fits the width.
const viewOf = (width: number, height: number) => {
  const wide = width / height;
  return [min(0.43, 0.35 * wide), min(0.3, max(0, (wide - 1) * 0.36)), -0.16];
};

function makePainter(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERT],
    [gl.FRAGMENT_SHADER, FRAG],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "aDot");
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) || "EmberLotus: shader failed");
  gl.useProgram(program);
  const load = (data: Float32Array | null) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    if (data) gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    return array;
  };
  const { data, cover, skin, petal, stamens, stem } = makeDust();
  const dust = load(data);
  const loose = load(null); // its buffer stays bound, and is filled anew for every frame
  gl.enable(gl.BLEND);
  const [res, clock, age_, view_, look_, which, shape, habit] = ["uRes", "uTime", "uAge", "uView", "uLook", "uKind", "uShape", "uHabit"].map((name) =>
    gl.getUniformLocation(program, name),
  );
  const petals = makePetals();

  const paint = (kind: number, [first, count]: Range, share = 1) => {
    gl.uniform1i(which, kind);
    // Grains of light never add up to more than white; the veils cover what is behind them.
    if (kind <= SKIN) gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_COLOR);
    gl.drawArrays(kind <= SKIN ? gl.TRIANGLES : gl.POINTS, first, round(count * share));
  };
  return ({ time, age, look, view, pollen, share }: Frame) => {
    const { width, height } = gl.canvas;
    gl.viewport(0, 0, width, height);
    gl.uniform2f(res, width, height);
    gl.uniform1f(clock, time);
    gl.uniform1f(age_, age);
    gl.uniform3fv(view_, view);
    gl.uniform2fv(look_, look);
    gl.bindVertexArray(dust);
    paint(DARK, cover);
    paint(STEM, stem);
    for (const each of petals) {
      gl.uniform4fv(shape, each.shape);
      gl.uniform4fv(habit, each.habit);
      paint(SKIN, skin);
      paint(PETAL, petal, share);
    }
    paint(STAMEN, stamens);
    gl.bindVertexArray(loose);
    gl.bufferData(gl.ARRAY_BUFFER, pollen.data, gl.DYNAMIC_DRAW);
    paint(POLLEN, [0, pollen.data.length / 4]);
  };
}

function mountLotus(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return; // the dark background stays
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  const pollen = makePollen(110);
  let time = 40,
    age = 1.2, // never quite a closed bud
    last = 0,
    raf = 0,
    visible = false,
    scattered = false,
    share = 1,
    view = [0, 0, 0];
  const cursor = [9, 9], // in heights of the scene from its middle; far away until it moves
    before = [9, 9],
    wind = [0, 0],
    aim = [0, 0],
    turned = [0, 0];

  function draw() {
    if (!canvas.width || !canvas.height) return;
    // The view wanders slowly, and leans a touch with the cursor.
    const look = [0.13 * sin(time * 0.11) + 0.05 * sin(time * 0.19 + 2) + turned[0], 0.47 + 0.045 * sin(time * 0.14 + 1) + turned[1]];
    paint?.({ time, age: calm.matches ? 99 : age, look, view, pollen, share });
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const step = last ? min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += step;
    age += step;
    for (const k of [0, 1]) {
      turned[k] += (aim[k] - turned[k]) * (1 - exp(-step * 1.6));
      // The wind builds up while the cursor moves, and dies down after.
      const speed = step ? max(-2, min(2, (cursor[k] - before[k]) / step)) : 0;
      wind[k] += (speed - wind[k]) * (1 - exp(-step * 5));
      before[k] = cursor[k];
    }
    pollen.move(step, time, canvas.width / canvas.height, view, cursor, wind);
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
    if (!W || !H) return;
    const ratio = min(devicePixelRatio || 1, 2, sqrt(4000000 / (W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    view = viewOf(W, H);
    // A small flower needs less dust to look as dense.
    share = min(1, max(0.35, (view[0] * canvas.height) / 420));
    if (!scattered) {
      scattered = true;
      pollen.scatter(W / H, view);
      pollen.move(0, time, W / H, view, cursor, wind);
    }
    draw();
  }

  // Listens on the window, so the flower also answers under links and text.
  function move(event: PointerEvent) {
    if (event.pointerType === "touch") return;
    const rect = main.getBoundingClientRect();
    if (!rect.height) return;
    const first = cursor[0] === 9;
    cursor[0] = (event.clientX - rect.left - rect.width / 2) / rect.height;
    cursor[1] = 0.5 - (event.clientY - rect.top) / rect.height;
    if (first) [before[0], before[1]] = cursor;
    aim[0] = 0.07 * max(-1, min(1, cursor[0]));
    aim[1] = -0.05 * max(-1, min(1, cursor[1] * 2));
  }
  function leave() {
    cursor.fill(9);
    before.fill(9);
    aim.fill(0);
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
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
    // Browsers allow only a few contexts at once: hand this one back, with all it holds.
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
