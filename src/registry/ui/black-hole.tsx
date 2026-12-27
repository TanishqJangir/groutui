"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A black hole made of nothing but particles: a disc of glowing dust that spins round it, and the stars behind.
// Its pull bends their light the way a real one does, which is what lifts the far side of the disc into a halo.
// The cursor sheds dust that falls in, and a click drops a star. Anything inside it sits on top.
export function BlackHole({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountHole(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#030204] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

type Vec = [x: number, y: number, z: number];

const { sin, cos, tan, sqrt, exp, hypot, max, min, floor, PI } = Math;
const clamp = (t: number) => min(1, max(0, t));

// Lengths are in radii of the hole. The disc lies flat on y = 0 and spins about y.
const EYE = 26; // how far away we are
const SPEED = 6; // how fast everything goes round
const ROLL = -0.3; // tilt of the whole scene on the page
const SPECKS = 360_000; // in the disc
const STARS = 90_000; // all round us, so only a few are ever in view
const DUST = 7000; // what the cursor sheds

// Where light from a place ends up on the page, for every distance from the hole (across, as 1 / distance) and
// every angle it has to go round the hole to reach us (down, up to one and a half turns).
const NEAR = 384;
const ROUND = 768;
const TURNS = 3 * PI;

function bendTable() {
  const table = new Float32Array(NEAR * ROUND).fill(1e3);
  // Follow rays back from the eye, most of them close to the one that circles the hole for ever.
  const edge = Math.asin((sqrt(27) / 2) * (sqrt(1 - 1 / EYE) / EYE));
  const angles: number[] = [];
  const fine = 420;
  for (let i = fine; i >= 0; i--) angles.push(edge * (1 - 10 ** ((-8 * i) / fine)));
  angles.sort((a, b) => a - b);
  for (let i = 0; i <= fine; i++) angles.push(edge + (1.45 - edge) * 10 ** (-8 * (1 - i / fine)));

  const step = TURNS / (ROUND - 1);
  const pull = (u: number) => 1.5 * u * u - u;
  let before = new Float32Array(ROUND).fill(1e9),
    shownBefore = 0;
  for (const angle of angles) {
    const shown = EYE * tan(angle);
    const path = new Float32Array(ROUND);
    let u = 1 / EYE,
      v = angle > 0 ? (u * sqrt(1 - u)) / tan(angle) : 1e6;
    for (let i = 0; i < ROUND; i++) {
      path[i] = u;
      // It fell in, or it left for the stars.
      if (u > 1.5 || (u < 0 && v > 0)) {
        path.fill(u > 0 ? 1e9 : -1e9, i);
        break;
      }
      for (let half = 0, h = step / 2; half < 2; half++) {
        const a1 = pull(u),
          v2 = v + (h / 2) * a1,
          a2 = pull(u + (h / 2) * v),
          v3 = v + (h / 2) * a2,
          a3 = pull(u + (h / 2) * v2),
          v4 = v + h * a3,
          a4 = pull(u + h * v3);
        u += (h / 6) * (v + 2 * v2 + 2 * v3 + v4);
        v += (h / 6) * (a1 + 2 * a2 + 2 * a3 + a4);
      }
    }
    // Between this ray and the last lie the places whose light arrives in between.
    for (let i = 0; i < ROUND; i++) {
      const high = min(before[i], 2),
        low = max(path[i], -0.5);
      if (high <= low) continue;
      const first = max(0, Math.ceil(low * (NEAR - 1))),
        last = min(NEAR - 1, floor(high * (NEAR - 1)));
      for (let j = first; j <= last; j++)
        table[i * NEAR + j] = shownBefore + ((shown - shownBefore) * (high - j / (NEAR - 1))) / (high - low);
    }
    before = path;
    shownBefore = shown;
  }
  return table;
}

const SPECK = `#version 300 es
precision highp float;
precision highp int;
uniform highp sampler2D uBend;
uniform mat3 uCamera; // right, up and towards us
uniform vec4 uView; // size of one length on the page, and where the hole is
uniform float uTime, uPixel, uGain, uPulse;
uniform int uKind, uOrder; // 0 disc, 1 stars, 2 dust; and how many times the light went round the hole
in vec4 aDust;
out vec3 vLight;
const float PI = 3.14159265;

uint state;
float roll() {
  state = state * 747796405u + 2891336453u;
  uint w = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
  return float((w >> 22u) ^ w) / 4294967296.;
}
void seed(int n, uint salt) { state = uint(n) * 2654435769u + salt; roll(); }

float bend(float turn, float near) {
  vec2 at = vec2(near * ${NEAR - 1}., turn / (3. * PI) * ${ROUND - 1}.);
  ivec2 i = clamp(ivec2(at), ivec2(0), ivec2(${NEAR - 2}, ${ROUND - 2}));
  vec2 f = at - vec2(i);
  return mix(mix(texelFetch(uBend, i, 0).r, texelFetch(uBend, i + ivec2(1, 0), 0).r, f.x),
    mix(texelFetch(uBend, i + ivec2(0, 1), 0).r, texelFetch(uBend, i + ivec2(1, 1), 0).r, f.x), f.y);
}
// Embers, gold, white and at last blue, as things get hotter.
vec3 glow(float heat) {
  vec3 c = mix(vec3(.55, .045, .02), vec3(1., .27, .05), smoothstep(.12, .42, heat));
  c = mix(c, vec3(1., .62, .27), smoothstep(.4, .75, heat));
  c = mix(c, vec3(1., .9, .78), smoothstep(.75, 1.15, heat));
  return mix(c, vec3(.62, .79, 1.), smoothstep(1.15, 1.8, heat));
}

void main() {
  gl_Position = vec4(2., 2., 2., 1.);
  gl_PointSize = 1.;
  vLight = vec3(0.);
  vec3 p, tint = vec3(1.);
  float r = 1e9, power = 1., size = 1., heat = 0.;

  if (uKind == 0) {
    int strand = gl_VertexID / 96;
    seed(strand, 77u);
    float a = roll(), start = roll() * 2. * PI, b = roll(), c = roll(), d = roll(), kind = roll();
    seed(gl_VertexID, 991u);
    float e = roll(), f = roll(), g = roll() + roll() - 1.;
    if (kind < .62) {
      // Threads: specks that go round one behind the other, each a little further out.
      float along = (float(gl_VertexID % 96) + e) / 96., arc = .25 + 2.6 * b * b;
      r = 2.75 + 11. * pow(a, 1.35);
      float turn = start + uTime * ${SPEED.toFixed(1)} * .7071 * pow(r, -1.5) - along * arc;
      r *= 1. + .035 * along * arc + .012 * g * (.3 + along);
      p = vec3(cos(turn), (c - .5) * .05 + .012 * g, -sin(turn));
      power = (.25 + 2.6 * pow(d, 5.)) * pow(1. - along, 1.3) * smoothstep(0., .02, along);
      size = 1. + .5 * f;
    } else if (kind < .93) {
      // Loose dust, some of it high over the disc.
      r = 2.7 + 13. * pow(e, 1.25);
      float turn = f * 2. * PI + uTime * ${SPEED.toFixed(1)} * .7071 * pow(r, -1.5), lift = g * g * g;
      p = vec3(cos(turn), .03 * g + .3 * lift * smoothstep(3., 8., r), -sin(turn));
      float twinkle = roll();
      power = .3 + 1.6 * pow(twinkle, 12.) * (.6 + .4 * sin(uTime * 2. + twinkle * 900.));
      size = 1. + 1.1 * pow(roll(), 6.);
    } else {
      // The last lap: threads that let go of the inner edge and wind down into the dark.
      float along = (float(gl_VertexID % 96) + e) / 96.;
      float life = fract(uTime * (.07 + .05 * b) + a) - along * .16;
      if (life < 0.) return;
      r = mix(3.7, 1.02, life * life * (.4 + .6 * life));
      p = vec3(0., .008 * g, 0.);
      float turn = start + life * (9. + 5. * c) + .02 * g;
      p.xz = vec2(cos(turn), -sin(turn));
      power = .8 * smoothstep(0., .15, life) * (1. - along);
    }
    // Lanes in the disc, and an outer edge that fades away.
    float lanes = .5 + .28 * sin(r * 5.1 + 1.) + .2 * sin(r * 11.7) + .16 * sin(r * 23. + 2.);
    power *= mix(1., clamp(lanes, .04, 1.2), smoothstep(2.9, 3.6, r)) * smoothstep(15.5, 8., r) * (.5 + 5. / (r * r));
    float wave = (r - 1.5 - 5.5 * uPulse) / .8;
    power *= 1. + 3.5 * exp(-wave * wave - .45 * uPulse);
    heat = 2.05 * pow(r, -.62);
    p = normalize(p);
  } else if (uKind == 1) {
    seed(gl_VertexID, 5u);
    float y = roll() * 2. - 1., turn = roll() * 2. * PI, a = roll(), b = roll();
    p = vec3(sqrt(1. - y * y) * vec2(cos(turn), sin(turn)), y).xzy;
    float big = pow(b, 26.);
    power = .05 + .16 * b * b + 3.5 * big;
    power *= .8 + .2 * sin(uTime * (1. + 2. * a) + b * 900.);
    size = 1. + 1.3 * big;
    tint = mix(vec3(1., .8, .62), vec3(.66, .8, 1.), smoothstep(.2, .8, roll()));
  } else {
    r = length(aDust.xyz);
    if (aDust.w <= 0. || r < 1.01) return;
    p = aDust.xyz / r;
    power = 2.6 * aDust.w;
    size = 1.35;
  }

  float near = 1. / r;
  vec3 seen = p * uCamera; // across, up and towards us
  float turn = acos(clamp(seen.z, -1., 1.));
  vec2 way = normalize(seen.xy + 1e-7);
  float side = uOrder == 1 ? -1. : 1.;
  if (uOrder == 1) turn = 2. * PI - turn;
  if (uOrder == 2) turn += 2. * PI;
  float far = bend(turn, near);
  if (far > 60.) return;
  vec2 at = way * side * far;

  if (uKind != 1) {
    // What comes towards us is brighter and bluer, and what is deep down is dimmer and redder.
    float held = min(near, .333), spin = sqrt(.5 * held * held * held) * side * far * way.x * uCamera[1].y;
    float shift = sqrt((1. - 1.5 * held) * clamp((1. - near) / .667, 0., 1.)) / (1. - .8 * min(spin, .65));
    // Fresh dust is cold and blue, and only heats up on its way in.
    tint = uKind == 0 ? glow(heat * shift) : mix(vec3(1., .72, .42), vec3(.3, .55, 1.), smoothstep(1.6, 4.2, r));
    power *= 2.2 * shift * shift * shift / (1. + .55 * shift * shift * shift);
    // Light that went round the hole makes the bright rim. Only over the top: below, it would cross the disc.
    if (uOrder > 0) power *= (uOrder == 1 ? .4 : .12) * smoothstep(-.12, .2, side * way.y);
    // Specks close to us are out of focus.
    float blur = uOrder > 0 ? 0. : max(0., ${EYE}. / (${EYE}. - r * seen.z) - 1.22);
    size += 7. * blur * blur;
  } else power *= smoothstep(9., 13., far); // closer in, their bent light would draw a ring over the disc

  float c = cos(${ROLL}), s = sin(${ROLL});
  at = mat2(c, s, -s, c) * at;
  gl_Position = vec4(at * uView.xy + uView.zw, 0., 1.);
  float wide = max(2., 2. * size * uPixel);
  gl_PointSize = wide;
  vLight = tint * power * uGain * (4. * uPixel * uPixel) / (wide * wide);
}`;

const LIGHT = `#version 300 es
precision highp float;
in vec3 vLight;
out vec4 colour;
void main() {
  vec2 d = gl_PointCoord * 2. - 1.;
  colour = vec4(vLight * max(0., 1. - dot(d, d)), 1.);
}`;

const COVER = `#version 300 es
out vec2 vAt;
void main() { vAt = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(vAt * 2. - 1., 0., 1.); }`;

// Softens a picture on its way to a smaller or a larger one: that is the glow.
const SOFTEN = `#version 300 es
precision highp float;
uniform sampler2D uFrom;
uniform float uPart;
in vec2 vAt;
out vec4 colour;
void main() {
  vec2 e = 1. / vec2(textureSize(uFrom, 0));
  colour = .25 * uPart * (texture(uFrom, vAt + e) + texture(uFrom, vAt - e) + texture(uFrom, vAt + vec2(e.x, -e.y)) + texture(uFrom, vAt + vec2(-e.x, e.y)));
}`;

const FINISH = `#version 300 es
precision highp float;
uniform sampler2D uFrom, uGlow;
uniform float uFade;
in vec2 vAt;
out vec4 colour;
void main() {
  vec3 c = texture(uFrom, vAt).rgb + .085 * texture(uGlow, vAt).rgb;
  c = 1. - exp(-c / (1. + .16 * max(c.r, max(c.g, c.b))) * 1.25);
  c = pow(c, vec3(.82)) * uFade + vec3(.012, .008, .016);
  // A little noise, or the dark parts of the glow show steps.
  colour = vec4(c + (fract(52.9829 * fract(dot(gl_FragCoord.xy, vec2(.06711, .00584)))) - .5) / 255., 1.);
}`;

type Scene = {
  camera: number[];
  view: number[];
  time: number;
  pixel: number;
  pulse: number;
  fade: number;
  share: number; // of the specks to draw
  dust: Float32Array;
};

function makePainter(gl: WebGL2RenderingContext, bends: Float32Array) {
  const fine = gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float");

  function program(vertex: string, fragment: string) {
    const made = gl.createProgram()!;
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(made, shader);
    }
    gl.bindAttribLocation(made, 0, "aDust");
    gl.linkProgram(made);
    if (!gl.getProgramParameter(made, gl.LINK_STATUS) && !gl.isContextLost())
      throw new Error([gl.getProgramInfoLog(made), ...gl.getAttachedShaders(made)!.map((s) => gl.getShaderInfoLog(s))].join("\n"));
    const places = new Map<string, WebGLUniformLocation | null>();
    return {
      use: () => gl.useProgram(made),
      at(name: string) {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(made, name));
        return places.get(name)!;
      },
    };
  }
  const specks = program(SPECK, LIGHT);
  const soften = program(COVER, SOFTEN);
  const finish = program(COVER, FINISH);

  const table = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, table);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R32F, NEAR, ROUND, 0, gl.RED, gl.FLOAT, bends);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, DUST * 16, gl.DYNAMIC_DRAW);
  gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
  gl.blendFunc(gl.ONE, gl.ONE);

  // The scene at full size, then smaller and smaller copies for the glow.
  let layers: { texture: WebGLTexture; frame: WebGLFramebuffer; w: number; h: number }[] = [];
  function resize() {
    for (const { texture, frame } of layers) {
      gl.deleteTexture(texture);
      gl.deleteFramebuffer(frame);
    }
    layers = Array.from({ length: 7 }, (_, i) => {
      const w = max(1, gl.canvas.width >> i),
        h = max(1, gl.canvas.height >> i);
      const texture = gl.createTexture(),
        frame = gl.createFramebuffer();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texStorage2D(gl.TEXTURE_2D, 1, fine ? gl.RGBA16F : gl.RGBA8, w, h);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
      return { texture, frame, w, h };
    });
  }

  function paint(scene: Scene) {
    if (layers[0]?.w !== gl.canvas.width || layers[0].h !== gl.canvas.height) resize();
    const onto = (i: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, layers[i].frame);
      gl.viewport(0, 0, layers[i].w, layers[i].h);
    };
    onto(0);
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    specks.use();
    gl.bindTexture(gl.TEXTURE_2D, table);
    gl.uniformMatrix3fv(specks.at("uCamera"), false, scene.camera);
    gl.uniform4fv(specks.at("uView"), scene.view);
    gl.uniform1f(specks.at("uTime"), scene.time);
    gl.uniform1f(specks.at("uPixel"), scene.pixel);
    gl.uniform1f(specks.at("uPulse"), scene.pulse);
    const put = (kind: number, order: number, count: number, gain: number) => {
      gl.uniform1i(specks.at("uKind"), kind);
      gl.uniform1i(specks.at("uOrder"), order);
      gl.uniform1f(specks.at("uGain"), gain);
      gl.drawArrays(gl.POINTS, 0, floor(count));
    };
    const { share } = scene;
    put(1, 0, STARS, 1);
    put(0, 0, SPECKS * share, 1.5 / share);
    put(0, 1, SPECKS * share * 0.6, 1.5 / share);
    put(0, 2, SPECKS * share * 0.2, 1.5 / share);
    gl.enableVertexAttribArray(0);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, scene.dust);
    put(2, 0, DUST, 1);
    put(2, 1, DUST, 0.6);
    gl.disableVertexAttribArray(0);

    soften.use();
    gl.disable(gl.BLEND);
    gl.uniform1f(soften.at("uPart"), 1);
    for (let i = 1; i < layers.length; i++) {
      onto(i);
      gl.bindTexture(gl.TEXTURE_2D, layers[i - 1].texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.enable(gl.BLEND);
    for (let i = layers.length - 2; i > 0; i--) {
      onto(i);
      gl.bindTexture(gl.TEXTURE_2D, layers[i + 1].texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, gl.canvas.width, gl.canvas.height);
    finish.use();
    gl.uniform1i(finish.at("uGlow"), 1);
    gl.uniform1f(finish.at("uFade"), scene.fade);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, layers[1].texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, layers[0].texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  return paint;
}

function mountHole(main: HTMLDivElement) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, powerPreference: "high-performance" });
  if (!gl) return;
  main.appendChild(canvas);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const bends = bendTable();
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl, bends);

  let time = 0,
    last = 0,
    raf = 0,
    visible = false;
  let W = 0,
    H = 0,
    unit = 1, // one radius of the hole, in pixels of the page
    middle = [0, 0];
  let right: Vec = [1, 0, 0],
    up: Vec = [0, 1, 0],
    ahead: Vec = [0, 0, 1]; // towards us
  let share = 1,
    slow = 0;

  // Dust the cursor has shed: where it is, how bright, how fast, and how long it still has.
  const dust = new Float32Array(DUST * 4);
  const speeds = new Float32Array(DUST * 3);
  const lives = new Float32Array(DUST);
  let slot = 0,
    eaten = 0,
    pulse = 99, // seconds since the last wave of light set off
    nextStar = 9;
  let cursor: { x: number; y: number } | null = null;

  function look() {
    // It opens from high above the disc and sinks until we look along it, then keeps drifting.
    const start = calm.matches ? 1 : clamp(time / 6);
    const eased = 1 - (1 - start) ** 3;
    const lift = 0.95 * (1 - eased) + eased * (0.13 + 0.045 * sin(time * 0.11)),
      turn = 0.6 + time * 0.007;
    ahead = [cos(lift) * sin(turn), sin(lift), cos(lift) * cos(turn)];
    right = [cos(turn), 0, -sin(turn)];
    up = [-sin(lift) * sin(turn), cos(lift), -sin(lift) * cos(turn)];
  }

  // The place beside the hole that shows up at a point of the page, or null in the dark itself.
  function placeAt(x: number, y: number): Vec | null {
    const px = (x - middle[0]) / unit,
      py = (middle[1] - y) / unit;
    const ax = px * cos(ROLL) + py * sin(ROLL),
      ay = py * cos(ROLL) - px * sin(ROLL),
      shown = hypot(ax, ay);
    const row = Math.round((PI / 2 / TURNS) * (ROUND - 1)) * NEAR;
    let j = NEAR - 1;
    while (j > 1 && bends[row + j] < shown) j--;
    const r = (NEAR - 1) / j;
    if (r < 1.4) return null;
    return right.map((v, i) => ((v * ax + up[i] * ay) / shown) * r) as Vec;
  }

  function shed(at: Vec, count: number, spread: number, throwX = 0, throwY = 0) {
    const r = hypot(...at),
      flat = hypot(at[0], at[2]) || 1;
    // Too slow to stay in orbit, so it falls.
    const speed = (0.84 * SPEED * sqrt(0.5 / r)) / flat;
    for (let n = 0; n < count; n++) {
      const i = slot;
      slot = (slot + 1) % DUST;
      const far = spread * Math.random() ** 0.7,
        a = Math.random() * 2 * PI,
        z = Math.random() * 2 - 1,
        s = sqrt(1 - z * z);
      const off = [far * s * cos(a), far * z, far * s * sin(a)];
      const around = [at[2] * speed, 0, -at[0] * speed];
      for (let k = 0; k < 3; k++) {
        dust[i * 4 + k] = at[k] + off[k];
        speeds[i * 3 + k] = around[k] + right[k] * throwX + up[k] * throwY + (Math.random() - 0.5) * 0.25;
      }
      lives[i] = 7 + Math.random() * 5;
      dust[i * 4 + 3] = 0;
    }
  }

  function fall(step: number) {
    for (let i = 0; i < DUST; i++) {
      if (lives[i] <= 0) continue;
      const d = i * 4,
        s = i * 3;
      const x = dust[d],
        y = dust[d + 1],
        z = dust[d + 2],
        r = hypot(x, y, z);
      lives[i] -= step;
      if (r < 1.06 || lives[i] <= 0) {
        if (r < 1.06) eaten++;
        lives[i] = dust[d + 3] = 0;
        continue;
      }
      const pull = (0.5 * SPEED * SPEED * step) / (max(0.25, r - 1) ** 2 * r);
      // The disc drags it along, and down into its own plane.
      const drag = min(1, step * (0.12 + 1.2 * exp(-y * y * 6) * exp(-r * 0.25))),
        flat = hypot(x, z) || 1,
        orbit = (SPEED * sqrt(0.5 / flat)) / flat;
      speeds[s] += -x * pull + (z * orbit * 0.8 - speeds[s]) * drag;
      speeds[s + 1] += -y * pull - speeds[s + 1] * drag;
      speeds[s + 2] += -z * pull + (-x * orbit * 0.8 - speeds[s + 2]) * drag;
      dust[d] += speeds[s] * step;
      dust[d + 1] += speeds[s + 1] * step;
      dust[d + 2] += speeds[s + 2] * step;
      dust[d + 3] += (min(1, lives[i] / 2) - dust[d + 3]) * min(1, step * 5);
    }
    // A good meal sends a wave of light out through the disc.
    pulse += step;
    eaten *= exp(-step * 0.5);
    if (eaten > 260 && pulse > 4) {
      pulse = 0;
      eaten = 0;
    }
  }

  function draw() {
    if (!canvas.width || !canvas.height) return;
    look();
    paint?.({
      camera: [...right, ...up, ...ahead],
      view: [(2 * unit) / W, (2 * unit) / H, (2 * middle[0]) / W - 1, 1 - (2 * middle[1]) / H],
      time: time + 40,
      // On a large page specks are a little larger too, or they would thin out.
      pixel: (canvas.width / W) * clamp(unit / 52 / 2 + 0.5),
      pulse,
      fade: calm.matches ? 1 : clamp(time / 1.6),
      share,
      dust,
    });
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (last) {
      const gap = now - last,
        step = min(0.05, gap / 1000);
      time += step;
      // On a slow machine, draw fewer specks and make each one brighter.
      slow = max(0, slow + (gap > 26 && gap < 400 ? 1 : -1));
      if (slow > 90 && share > 0.5) {
        share *= 0.75;
        slow = 0;
      }
      if (cursor) {
        const at = placeAt(cursor.x, cursor.y);
        if (at) shed(at, 2, 0.12);
      }
      if (time > nextStar) {
        nextStar = time + 11 + Math.random() * 7;
        const a = Math.random() * 2 * PI,
          r = 7 + Math.random() * 3;
        shed([r * cos(a), (Math.random() - 0.5) * 7, r * sin(a)], 900, 0.4);
      }
      fall(step);
    }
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
    W = main.clientWidth;
    H = main.clientHeight;
    if (!W || !H) return;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the specks look soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2600000 / (W * H)));
    canvas.width = floor(W * ratio);
    canvas.height = floor(H * ratio);
    const tall = H > W;
    unit = tall ? min(W * 0.088, H * 0.05) : min(H * 0.066, W * 0.042);
    middle = tall ? [W * 0.52, H * 0.31] : [W * 0.62, H * 0.42];
    draw();
  }

  // Listens on the window, so it also works over links and text.
  function inside(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    const x = event.clientX - rect.left,
      y = event.clientY - rect.top;
    return visible && !calm.matches && x >= 0 && y >= 0 && x <= rect.width && y <= rect.height ? { x, y } : null;
  }
  function move(event: PointerEvent) {
    const to = inside(event),
      from = cursor;
    cursor = to;
    if (!to || !from) return;
    // Dust all along the way it came, thrown a little the way it went.
    const dx = to.x - from.x,
      dy = to.y - from.y,
      steps = min(14, Math.ceil(hypot(dx, dy) / 5));
    const push = (v: number) => max(-1.2, min(1.2, v / unit));
    for (let i = 1; i <= steps; i++) {
      const at = placeAt(from.x + (dx * i) / steps, from.y + (dy * i) / steps);
      if (at) shed(at, 5, 0.14, push(dx), push(-dy));
    }
  }
  function leave() {
    cursor = null;
  }
  function drop(event: PointerEvent) {
    const to = inside(event),
      at = to && placeAt(to.x, to.y);
    if (at) shed(at, 1500, 0.5);
  }

  const events = new AbortController();
  const { signal } = events;
  const options = { passive: true, signal };
  window.addEventListener("pointermove", move, options);
  window.addEventListener("pointerdown", drop, options);
  window.addEventListener("pointerup", (event) => event.pointerType !== "mouse" && leave(), options);
  window.addEventListener("pointercancel", leave, options);
  document.documentElement.addEventListener("pointerleave", leave, options);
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
      paint = makePainter(gl, bends);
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
