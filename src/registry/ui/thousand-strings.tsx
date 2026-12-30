"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A vast ship made of thousands of golden rods, drifting in the dark. Run the cursor across them and they ring:
// light runs out along each one from where it was struck. Your page goes on top.
export function ThousandStrings({
  turn = 34,
  rise = 5,
  distance = 1,
  position = [0.55, 0.77],
  colour = "#ffa64a",
  brightness = 1,
  speed = 1,
  pluck = true,
  className = "h-96",
  children,
}: {
  turn?: number;
  rise?: number;
  distance?: number;
  position?: [x: number, y: number];
  colour?: string;
  brightness?: number;
  speed?: number;
  pluck?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof mountStrings>>(undefined);
  const [x, y] = position;

  useEffect(() => {
    const view = mountStrings(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(
    () => viewRef.current?.set({ turn, rise, distance, x, y, colour, brightness, speed, pluck }),
    [turn, rise, distance, x, y, colour, brightness, speed, pluck],
  );

  return (
    <div className={`relative isolate w-full overflow-clip text-[#f7ead9] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. The plain
            colours show until the ship is ready, and stay where WebGL 2 is missing. */}
        <div
          ref={sceneRef}
          className="sticky top-0 h-full max-h-dvh overflow-hidden bg-[#070504] bg-[linear-gradient(172deg,transparent_52%,#2a1508_66%,#0b0604_82%)]"
        />
      </div>
      {children}
    </div>
  );
}

const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 1., 1.); }`;

const PARTS = 18; // straight pieces in a string while it swings. All the others are one piece.

// Every part of the ship is a rod: the long strings, the struts between them, and the strands the ribs are bound with.
const ROD_AT = `#version 300 es
precision highp float;
uniform mat3 uTurn; // from the ship to the camera: right, up, towards us
uniform vec4 uLens; // where the middle of the ship is on screen (-1 to 1), and how strongly it is enlarged each way
uniform float uFar, uTime, uPixel, uParts; // uPixel: the size of one pixel at distance 1
in vec4 aFrom; // where it starts, and how thick it is
in vec4 aTo; // where it ends, and a number of its own from 0 to 1
in vec2 aLit; // how freely the light reaches it, and 1 for a string that can be struck
in vec3 aStruck; // where along it, when, and how hard
out vec3 vAt, vAlong, vSide, vShip;
out float vAcross, vReach, vThin;
flat out vec4 vRod;
flat out vec3 vStruck;
void main() {
  float t = float(gl_VertexID >> 1) / uParts, side = float(gl_VertexID & 1) * 2. - 1.;
  vec3 p = mix(aFrom.xyz, aTo.xyz, t), along = aTo.xyz - aFrom.xyz;
  float size = length(along), since = uTime - aStruck.y;
  // A struck string swings, most in its middle, and settles.
  if (aStruck.z > 0. && since < 4.) {
    float rate = 34. / (1. + size * .5);
    p.y += sin(t * 3.14159 * 2.) * sin(since * rate) * exp(-since * 1.5) * aStruck.z * .011;
    p.y += sin(t * 3.14159) * sin(since * rate * .5) * exp(-since * 1.3) * aStruck.z * .013;
  }
  vec3 seen = uTurn * p; seen.z -= uFar;
  vec3 way = normalize(uTurn * along), out_ = normalize(cross(way, seen));
  float pixel = -seen.z * uPixel, wide = max(aFrom.w, pixel * .75);
  vThin = min(1., aFrom.w / wide);
  vec3 at = seen + out_ * side * wide;
  gl_Position = vec4(at.xy * uLens.zw - uLens.xy * at.z, -at.z * 1.002 - .3, -at.z); // from .15 to 150 away
  vShip = p; vAt = seen; vAlong = way; vSide = out_; vAcross = side; vReach = t * size;
  if (aFrom.w == 0.) gl_Position = vec4(2, 2, 2, 1); // it is swinging, and drawn apart from the rest
  vRod = vec4(aTo.w, aLit, size); vStruck = aStruck;
}`;
const ROD = `#version 300 es
precision highp float;
uniform vec3 uSun, uGold;
uniform float uTime, uBright, uSweep, uFar;
in vec3 vAt, vAlong, vSide, vShip;
in float vAcross, vReach, vThin;
flat in vec4 vRod;
flat in vec3 vStruck;
out vec4 colour;
float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
void main() {
  vec3 eye = normalize(-vAt), near = normalize(cross(vSide, vAlong));
  near *= sign(dot(near, eye));
  // Rolled like a rod, then cut into facets of uneven length, each with a lean of its own.
  float cut = vReach * (vRod.z > .5 ? .35 + 1.5 * pow(hash(vRod.x * 91.), 3.) : 4.) + vRod.x * 50., facet = floor(cut) + vRod.x * 311.;
  // On a string about as thin as a pixel the shading must not depend on where the pixel falls, or it breaks into dots.
  float across = mix(vAcross, .4 * sign(dot(vSide, uSun)), smoothstep(.3, .8, fwidth(vAcross)));
  vec3 n = normalize(near * sqrt(max(0., 1. - across * across)) + vSide * across + (vec3(hash(facet), hash(facet + 7.3), hash(facet + 3.1)) - .5) * .5);
  float lit = max(0., dot(n, uSun)), glance = max(0., dot(n, normalize(uSun + eye)));
  // Which facets flash depends on the angle of the light, and that is always changing a little.
  float angle = fract(hash(facet + 1.7) + uSweep), flash = exp(-pow((angle - .5) * 7., 2.));
  float shine = pow(glance, 24.) * (.25 + 5. * flash) + pow(glance, 5.) * .16;
  // The ribs throw their shadow a long way down the strings.
  float open = vRod.y * (vRod.z > .5 ? 1. - .86 * smoothstep(-2.7, -1.5, vShip.x) * smoothstep(.1, -.7, vShip.x) : 1.);
  vec3 deep = uGold * uGold * vec3(.8, .62, .5);
  vec3 seen = deep * (lit * .34 + .012) * open + uGold * shine * 2.3 * open;
  seen += vec3(1., .86, .66) * pow(glance, 60.) * flash * 5. * open;
  // A rim of light from behind, so the dark side still has an outline.
  seen += uGold * pow(1. - abs(dot(near, eye)), 3.) * .02;
  // The note: two flashes run apart from where the string was struck, and the whole of it glows for a moment.
  float since = uTime - vStruck.y;
  if (vStruck.z > 0. && since < 5.) {
    float away = abs(vReach - vStruck.x), front = since * 3.1;
    float run = exp(-pow((away - front) / (.09 + since * .09), 2.)) + .34 * exp(-max(0., front - away) * 2.2) * step(away, front);
    seen += (uGold * 3. + vec3(1.5, 1.2, .85)) * run * exp(-since * .8) * vStruck.z * 1.6 / max(vThin, .45);
  }
  seen *= uBright * vThin * mix(1., .45, smoothstep(uFar - 1., uFar + 5., -vAt.z));
  colour = vec4(seen, 1.);
}`;

// The dark behind it: a breath of copper dust and small, quiet stars.
const SKY = `#version 300 es
precision highp float;
uniform vec2 uSize;
uniform vec3 uGold;
uniform float uRatio, uBright;
out vec4 colour;
float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float cloud(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 5.; a *= .52; } return s; }
void main() {
  vec2 p = (gl_FragCoord.xy - .5 * uSize) / uSize.y;
  vec2 q = p * vec2(1.1, 2.2) + vec2(3., 1.);
  float dust = smoothstep(.42, .95, cloud(q + cloud(q * 1.7) * .9));
  vec3 seen = vec3(.0009, .0007, .00065) + mix(uGold, vec3(dot(uGold, vec3(.3, .5, .2))), .2) * dust * .0075 * uBright;
  for (int k = 0; k < 2; k++) {
    float cell = k == 0 ? 9. : 34.;
    vec2 at = gl_FragCoord.xy / uRatio / cell, id = floor(at);
    float r = hash(id + float(k) * 71.);
    if (r > (k == 0 ? .93 : .8)) {
      vec2 o = (at - id - .2 - .6 * vec2(hash(id + 3.), hash(id + 9.))) * cell;
      float power = k == 0 ? .05 + .12 * hash(id + 5.) : .15 + .75 * pow(hash(id + 5.), 5.);
      seen += mix(vec3(1., .8, .6), vec3(.8, .9, 1.), hash(id + 13.)) * power * exp(-dot(o, o) / (k == 0 ? .3 : .55)) * (1. - dust * .7);
    }
  }
  colour = vec4(seen, 1.);
}`;

// The sky never changes, so it is drawn once and then only copied.
const COPY = `#version 300 es
precision highp float;
uniform sampler2D uSky;
out vec4 colour;
void main() { colour = texelFetch(uSky, ivec2(gl_FragCoord.xy), 0); }`;

const FINISH = `#version 300 es
precision highp float;
uniform sampler2D uScene;
uniform vec2 uSize;
uniform float uOpen;
out vec4 colour;
void main() {
  vec2 at = gl_FragCoord.xy / uSize;
  vec3 seen = textureLod(uScene, at, 0.).rgb, halo = vec3(0);
  // Only the brightest glints spill over, and only a little.
  for (int k = 0; k < 2; k++) {
    float level = float(k) * 1.8 + 2.6;
    vec2 e = exp2(level) * 1.1 / uSize;
    for (int i = 0; i < 9; i++) {
      vec2 o = vec2(i % 3 - 1, i / 3 - 1);
      halo += min(textureLod(uScene, at + e * o, level).rgb, 3.) * exp(-dot(o, o) * .7) * (k == 0 ? .17 : .13);
    }
  }
  seen = (seen + halo * .2) * uOpen;
  seen = 1. - exp(-seen * 1.35);
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  colour = vec4(pow(seen, vec3(1. / 2.2)) + grain * .013, 1.);
}`;

const LENGTH = 6.4, // from the middle of the ship to its furthest tips
  GAP = 0.26, // from the middle to the flat side of either hull
  HIGH = 0.95, // how thick a hull is
  DEEP = 0.98, // and how deep, from its middle
  FLOATS = 10, // for each rod
  OPENING = 2.6; // seconds

// Lists every rod of the ship, always the same ones.
function buildShip() {
  let seed = 23;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 9; i++) random();
  const spread = (size: number) => (random() + random() - 1) * size;
  const rods: number[][] = [];
  type Point = [number, number, number];
  const add = (from: Point, to: Point, thick: number, open: number, string = 0) =>
    rods.push([...from, thick, ...to, random(), open, string]);

  for (const side of [1, -1]) {
    // How freely sunlight from above and in front reaches a place inside the hull.
    const open = (out: number, z: number) => {
      const top = side > 0 ? 1 - out : 0.55 + out * 0.5;
      return 1.35 * Math.exp(-3.1 * Math.max(0, top + (DEEP - z) * 0.32 - 0.18)) * (side > 0 ? 1 : 0.85);
    };
    for (let i = 0; i < 2500; i++) {
      // More of them near the skin of the hull than inside it.
      const angle = random() * Math.PI,
        shell = i % 5 ? 0.8 + 0.2 * random() : Math.sqrt(random());
      const out = Math.sin(angle) ** 0.75 * shell,
        z = Math.cos(angle) * shell * DEEP;
      // Long along the gap and shorter towards the outside, so that the hull comes to a point.
      const most = LENGTH * (1 - 0.7 * out ** 0.9 - 0.16 * (z / DEEP) ** 2);
      // Frayed: a few strings stand far out past the others.
      const reach = (part: number) => most * (0.3 + 0.62 * part + 0.34 * random() ** 5);
      const y = side * (GAP + out * HIGH);
      const [a, b] = random() < 0.42 ? [-reach(random() ** 0.6), reach(random() ** 0.6)] : random() < 0.5 ? [-reach(random() ** 0.35), -0.3 * random()] : [0.3 * random(), reach(random() ** 0.35)];
      add([a, y + spread(0.012), z + spread(0.012)], [b, y + spread(0.02), z + spread(0.02)], 0.0028 + 0.0075 * random() ** 3, open(out, z) * (0.1 + 1.25 * random() ** 2.4), 1);
    }
    // Thin struts that lace the strings together.
    for (let i = 0; i < 620; i++) {
      const angle = random() * Math.PI,
        out = Math.sin(angle) ** 0.75 * 0.96,
        z = Math.cos(angle) * 0.96 * DEEP;
      const x = spread(1) * LENGTH * 0.75 * (1 - 0.6 * out ** 1.25);
      const y = side * (GAP + out * HIGH),
        size = 0.05 + 0.22 * random() ** 2;
      add([x, y, z], [x + spread(size), y - side * size * random(), z + spread(size * 1.6)], 0.0035 + 0.003 * random(), open(out, z) * 0.9);
    }
    // Six ribs round the waist, each a bundle of strands bound into a frame with cut corners.
    for (let rib = 0; rib < 6; rib++) {
      const x = -0.86 + rib * 0.335 + spread(0.05),
        grown = 1.06 + 0.1 * Math.sin(1 + rib * 0.9);
      const frame = [
        [0.02, 1.02],
        [0.62, 1.1],
        [1.04, 0.66],
        [1.04, -0.66],
        [0.62, -1.1],
        [0.02, -1.02],
      ].map(([out, z]): Point => [x + spread(0.05), side * (GAP + out * HIGH * grown), z * DEEP * grown]);
      for (let k = 0; k + 1 < frame.length; k++) {
        const [from, to] = [frame[k], frame[k + 1]];
        // A thick dark heart, which hides what is behind it.
        for (let i = 0; i < 5; i++) add([from[0] + (i - 2) * 0.018, from[1], from[2]], [to[0] + (i - 2) * 0.018, to[1], to[2]], 0.03, 0.03);
        const lit = [0.75, 1, 1, 0.5, 0.2][k] * (side > 0 ? 1 : 0.6);
        for (let i = 0; i < 84; i++) {
          const a = i % 3 ? random() * 0.8 - 0.03 : -0.03,
            b = i % 3 ? Math.min(1.03, a + 0.2 + 0.7 * random()) : 1.03;
          // Side by side along the frame, with hardly any slant.
          const [across, above, inwards] = [spread(0.085), 0.018 + spread(0.036), spread(0.04)];
          const at = (t: number): Point => [
            from[0] + (to[0] - from[0]) * t + across + spread(0.008),
            from[1] + (to[1] - from[1]) * t + side * (above + spread(0.006)),
            from[2] + (to[2] - from[2]) * t + inwards,
          ];
          add(at(a), at(b), 0.004 + 0.012 * random() ** 3, lit * (0.12 + 1.3 * random() ** 2));
        }
      }
    }
  }
  // The heart, in the gap: a dark knot of struts with hoops round it, where the two hulls are tied together.
  for (let i = 0; i < 1000; i++) {
    const angle = random() * Math.PI * 2,
      x = spread(1.2);
    const r = (0.08 + 0.2 * Math.sqrt(random())) * Math.sqrt(Math.max(0.04, 1 - (x / 1.35) ** 2));
    const from: Point = [x, Math.sin(angle) * r, Math.cos(angle) * r * 1.8];
    // Most lie along the ship, a few cross it.
    const long = i % 4 ? 0.25 + 0.6 * random() : 0.05;
    add(from, [x + long, from[1] + spread(i % 4 ? 0.02 : 0.2), from[2] + spread(i % 4 ? 0.03 : 0.3)], 0.004 + 0.014 * random() ** 3, 0.03 + 0.32 * random() ** 4);
  }
  for (const [x, r] of [
    [0.72, 0.42],
    [0.86, 0.38],
    [0.98, 0.31],
    [-0.75, 0.34],
  ])
    for (let i = 0; i < 40; i++) {
      const at = (step: number): Point => [x, Math.sin((step * Math.PI) / 20) * r * 0.62, Math.cos((step * Math.PI) / 20) * r];
      add(at(i), at(i + 1.05), 0.009, 0.22);
    }
  // The ones that catch the light lie outside, so they go first: what they hide is then never shaded.
  return new Float32Array(rods.sort((a, b) => b[8] - a[8]).flat());
}

type View = {
  turn: number;
  rise: number;
  distance: number;
  x: number;
  y: number;
  colour: string;
  brightness: number;
  speed: number;
  pluck: boolean;
};

function mountStrings(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const ship = buildShip(),
    count = ship.length / FLOATS;
  const ringing = new Map<number, [along: number, when: number, force: number]>(); // the strings that were struck
  let gl: WebGL2RenderingContext | null = null;
  let steps: Record<"sky" | "copy" | "rods" | "finish", { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }>;
  let sharp: WebGLFramebuffer, plain: WebGLFramebuffer, picture: WebGLTexture, sky: WebGLTexture, colours: WebGLRenderbuffer, depths: WebGLRenderbuffer, still: WebGLVertexArrayObject, swinging: WebGLVertexArrayObject, rods: WebGLBuffer, notes: WebGLBuffer;
  let view: View | undefined,
    ratio = 1,
    time = 0,
    open = 0,
    last = 0,
    raf = 0,
    next = 3.5, // when the ship next plays a chord of its own
    visible = false,
    stale = true, // a new size or setting has not been drawn yet
    moved = true, // the sky has to be drawn again
    skipped = 0,
    samples = 4,
    slow = 0, // how many frames in a row took too long
    fine = 1; // lowered where the GPU cannot keep up
  let hand: { x: number; y: number } | null = null;

  // The camera, for drawing and for finding what the cursor touches.
  function camera() {
    const { width, height } = canvas;
    const sway = calm.matches ? 0 : Math.sin(time * 0.045) * 2.2;
    const a = ((view!.turn + sway) * Math.PI) / 180,
      b = ((view!.rise + (calm.matches ? 0 : Math.sin(time * 0.031 + 1) * 0.8)) * Math.PI) / 180;
    const [ca, sa, cb, sb] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b)];
    // Rows: right, up, towards us.
    const rows = [ca, 0, sa, sa * sb, cb, -ca * sb, -sa * cb, sb, ca * cb];
    const zoom = Math.max(width * 0.62, height * 0.95) * 2;
    return { rows, far: 7.5 * view!.distance, zx: zoom / width, zy: zoom / height, cx: view!.x * 2 - 1, cy: 1 - view!.y * 2, pixel: 2 / zoom };
  }
  function draw() {
    const { width, height } = canvas,
      { rows, far, zx, zy, cx, cy, pixel } = camera();
    const gold = [1, 3, 5].map((i) => (parseInt(view!.colour.slice(i, i + 2), 16) / 255) ** 2.2);
    const load = (name: keyof typeof steps) => {
      const { program, at } = steps[name];
      gl!.useProgram(program);
      gl!.uniform2f(at("uSize"), width, height);
      gl!.uniform3fv(at("uGold"), gold);
      gl!.uniform1f(at("uBright"), view!.brightness);
      gl!.uniform1f(at("uTime"), time);
      return at;
    };
    gl!.viewport(0, 0, width, height);
    if (moved) {
      gl!.disable(gl!.DEPTH_TEST);
      gl!.bindFramebuffer(gl!.FRAMEBUFFER, plain);
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, sky, 0);
      gl!.uniform1f(load("sky")("uRatio"), ratio);
      gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, picture, 0);
      moved = false;
    }
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, sharp);
    gl!.enable(gl!.DEPTH_TEST);
    gl!.clear(gl!.DEPTH_BUFFER_BIT);
    let at = load("rods");
    gl!.uniformMatrix3fv(at("uTurn"), true, rows);
    gl!.uniform4f(at("uLens"), cx, cy, zx, zy);
    gl!.uniform1f(at("uFar"), far);
    gl!.uniform1f(at("uPixel"), pixel);
    gl!.uniform1f(at("uSweep"), time * 0.012);
    // The sun, from above and behind our right shoulder, as the camera sees it.
    const sun = [0.42, 0.8, 0.43 + 0.12 * Math.sin(time * 0.06)],
      size = Math.hypot(...sun);
    gl!.uniform3fv(at("uSun"), sun.map((v) => v / size));
    gl!.uniform1f(at("uParts"), 1);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 4, count);
    if (ringing.size) {
      gl!.bindVertexArray(swinging);
      gl!.bindBuffer(gl!.ARRAY_BUFFER, notes);
      const rows = [...ringing].flatMap(([rod, note]) => [...ship.subarray(rod * FLOATS, (rod + 1) * FLOATS), ...note]);
      gl!.bufferData(gl!.ARRAY_BUFFER, new Float32Array(rows), gl!.DYNAMIC_DRAW);
      gl!.uniform1f(at("uParts"), PARTS);
      gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, PARTS * 2 + 2, ringing.size);
      gl!.bindVertexArray(still);
    }
    // Last, and as far away as can be: only where no string has been drawn.
    load("copy");
    gl!.depthFunc(gl!.LEQUAL);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.depthFunc(gl!.LESS);

    gl!.bindFramebuffer(gl!.READ_FRAMEBUFFER, sharp);
    gl!.bindFramebuffer(gl!.DRAW_FRAMEBUFFER, plain);
    gl!.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl!.COLOR_BUFFER_BIT, gl!.NEAREST);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    gl!.activeTexture(gl!.TEXTURE0);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    gl!.disable(gl!.DEPTH_TEST);
    at = load("finish");
    gl!.uniform1f(at("uOpen"), open * open * (3 - 2 * open));
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
  }

  function strike(rod: number, along: number, force: number) {
    ringing.set(rod, [along, time, force]);
    thicken(rod, 0);
  }
  // A string without thickness is left out of the ones that hang still.
  function thicken(rod: number, thick: number) {
    gl!.bindBuffer(gl!.ARRAY_BUFFER, rods);
    gl!.bufferSubData(gl!.ARRAY_BUFFER, (rod * FLOATS + 3) * 4, new Float32Array([thick]));
  }
  // Strikes every string that the cursor crossed on its way from one place to the other.
  function sweep(from: { x: number; y: number }, to: { x: number; y: number }) {
    const { rows, far, zx, zy, cx, cy } = camera();
    const project = (i: number) => {
      const [x, y, z] = [ship[i], ship[i + 1], ship[i + 2]];
      const near = far - (rows[6] * x + rows[7] * y + rows[8] * z);
      if (near < 0.1) return null;
      return [
        ((rows[0] * x + rows[1] * y + rows[2] * z) * zx) / near + cx,
        ((rows[3] * x + rows[4] * y + rows[5] * z) * zy) / near + cy,
        near,
      ];
    };
    const dx = to.x - from.x,
      dy = to.y - from.y;
    const hits: [open: number, rod: number, along: number][] = [];
    for (let rod = 0; rod < count; rod++) {
      const i = rod * FLOATS;
      if (!ship[i + 9] || ship[i + 8] < 0.16 || time - (ringing.get(rod)?.[1] ?? -1) < 0.35) continue;
      const a = project(i),
        b = project(i + 4);
      if (!a || !b) continue;
      const ex = b[0] - a[0],
        ey = b[1] - a[1],
        area = dx * ey - dy * ex;
      if (Math.abs(area) < 1e-9) continue;
      const s = ((a[0] - from.x) * ey - (a[1] - from.y) * ex) / area,
        t = ((a[0] - from.x) * dy - (a[1] - from.y) * dx) / area;
      if (s < 0 || s > 1 || t < 0 || t > 1) continue;
      // Halfway on screen is not halfway along: the near end looks longer.
      const true_ = (t * a[2]) / (t * a[2] + (1 - t) * b[2]);
      hits.push([ship[i + 8], rod, true_ * Math.abs(ship[i + 4] - ship[i])]);
    }
    // A quick stroke crosses hundreds: only the ones that catch the most light ring.
    const force = Math.min(1, 0.45 + Math.hypot(dx, dy) * 3);
    for (const [, rod, along] of hits.sort((a, b) => b[0] - a[0]).slice(0, 18)) strike(rod, along, force);
  }
  // The ship speaks for itself now and then: five strings, struck together at its waist.
  function chord() {
    for (let left = 5, tries = 0; left && tries < 400; tries++) {
      const rod = Math.floor(Math.random() * count),
        i = rod * FLOATS;
      if (!ship[i + 9] || ship[i + 8] < 0.45 || ship[i] > -1 || ship[i + 4] < 1) continue;
      strike(rod, -ship[i], 0.75);
      left--;
    }
  }

  function loop(now: number) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    raf = 0;
    if (!gl || !visible || !view || !scene.clientHeight) return;
    const moving = !calm.matches && view.speed > 0;
    const opening = open < 1;
    open = calm.matches ? 1 : Math.min(1, open + step / OPENING);
    if (moving) time += step * view.speed;
    for (const [rod, [, when]] of ringing)
      if (time - when > 5) {
        ringing.delete(rod);
        thicken(rod, ship[rod * FLOATS + 3]);
      }
    // Fewer pixels where every frame counts and they come too slowly.
    slow = ringing.size && step > 0.024 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 24 && fine > 0.55) {
      fine *= 0.8;
      slow = 0;
      size();
    }
    if (moving && time > next) {
      chord();
      next = time + 7 + Math.random() * 5;
    }
    // While no string rings, only the light moves, and slowly: every second frame is enough.
    if (stale || opening || ringing.size || ++skipped > 1) {
      draw();
      skipped = 0;
      stale = false;
    }
    if (moving || open < 1) raf = requestAnimationFrame(loop);
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    stale = true;
    raf = visible && gl ? requestAnimationFrame(loop) : 0;
  }
  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!W || !H) return;
    // shortcut: caps the pixels so an integrated GPU keeps up with a moving picture; raise it for faster ones.
    // Half as fine again as the screen where there is room: hair-thin strings need it to look unbroken.
    ratio = Math.min((devicePixelRatio || 1) * 1.6, 2, Math.sqrt(2.7e6 / (W * H))) * fine;
    const width = (canvas.width = Math.round(W * ratio)),
      height = (canvas.height = Math.round(H * ratio));
    if (!gl) return;
    for (const [buffer, format] of [
      [colours, gl.R11F_G11F_B10F],
      [depths, gl.DEPTH_COMPONENT24],
    ] as const) {
      gl.bindRenderbuffer(gl.RENDERBUFFER, buffer);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, format, width, height);
    }
    for (const [unit, texture] of [sky, picture].entries()) {
      gl.activeTexture(gl.TEXTURE1 - unit);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R11F_G11F_B10F, width, height, 0, gl.RGB, gl.HALF_FLOAT, null);
    }
    moved = true;
    // Drawn at once: a new size clears the picture.
    if (view) draw();
  }
  function start() {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context?.getExtension("EXT_color_buffer_float")) return;
    const build = (vertex: string, fragment: string) => {
      const program = context.createProgram();
      for (const [type, source] of [
        [context.VERTEX_SHADER, vertex],
        [context.FRAGMENT_SHADER, fragment],
      ] as const) {
        const shader = context.createShader(type)!;
        context.shaderSource(shader, source);
        context.compileShader(shader);
        context.attachShader(program, shader);
      }
      ["aFrom", "aTo", "aLit", "aStruck"].forEach((name, place) => context.bindAttribLocation(program, place, name));
      context.linkProgram(program);
      if (!context.getProgramParameter(program, context.LINK_STATUS) && !context.isContextLost())
        throw new Error(context.getProgramInfoLog(program) ?? "ThousandStrings: shader failed");
      const places = new Map<string, WebGLUniformLocation | null>();
      const at = (name: string) => {
        if (!places.has(name)) places.set(name, context.getUniformLocation(program, name));
        return places.get(name)!;
      };
      return { program, at };
    };
    steps = { sky: build(FULL, SKY), copy: build(FULL, COPY), rods: build(ROD_AT, ROD), finish: build(FULL, FINISH) };
    samples = Math.min(4, ...context.getInternalformatParameter(context.RENDERBUFFER, context.R11F_G11F_B10F, context.SAMPLES).slice(0, 1));

    [rods, notes] = [context.createBuffer(), context.createBuffer()];
    [swinging, still] = ([notes, rods] as const).map((buffer) => {
      const list = context.createVertexArray(),
        parts = buffer === notes ? [4, 4, 2, 3] : [4, 4, 2];
      context.bindVertexArray(list);
      context.bindBuffer(context.ARRAY_BUFFER, buffer);
      parts.forEach((length, place) => {
        context.enableVertexAttribArray(place);
        context.vertexAttribPointer(place, length, context.FLOAT, false, parts.reduce((sum, n) => sum + n) * 4, [0, 16, 32, 40][place]);
        context.vertexAttribDivisor(place, 1);
      });
      return list;
    });
    context.bufferData(context.ARRAY_BUFFER, ship, context.DYNAMIC_DRAW);
    ringing.clear();

    [colours, depths] = [context.createRenderbuffer(), context.createRenderbuffer()];
    [sharp, plain] = [context.createFramebuffer(), context.createFramebuffer()];
    [picture, sky] = [picture, sky].map((_, unit) => {
      const texture = context.createTexture();
      context.activeTexture(context.TEXTURE0 + unit);
      context.bindTexture(context.TEXTURE_2D, texture);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, unit ? context.NEAREST : context.LINEAR_MIPMAP_LINEAR);
      for (const side of [context.TEXTURE_WRAP_S, context.TEXTURE_WRAP_T]) context.texParameteri(context.TEXTURE_2D, side, context.CLAMP_TO_EDGE);
      return texture;
    });
    context.useProgram(steps.copy.program);
    context.uniform1i(steps.copy.at("uSky"), 1);
    for (const [buffer, place] of [
      [colours, context.COLOR_ATTACHMENT0],
      [depths, context.DEPTH_ATTACHMENT],
    ] as const) {
      context.bindRenderbuffer(context.RENDERBUFFER, buffer);
      context.bindFramebuffer(context.FRAMEBUFFER, sharp);
      context.framebufferRenderbuffer(context.FRAMEBUFFER, place, context.RENDERBUFFER, buffer);
    }
    context.bindFramebuffer(context.FRAMEBUFFER, plain);
    context.framebufferTexture2D(context.FRAMEBUFFER, context.COLOR_ATTACHMENT0, context.TEXTURE_2D, picture, 0);
    context.activeTexture(context.TEXTURE0);
    gl = context;
    if (!canvas.isConnected) scene.append(canvas);
    size();
    play();
  }

  const events = new AbortController();
  const { signal } = events;
  calm.addEventListener("change", play, { signal });
  // Listens to the whole window, as your page lies on top.
  addEventListener(
    "pointermove",
    (event) => {
      if (!gl || !visible || !view?.pluck || calm.matches || !view.speed) return;
      const box = scene.getBoundingClientRect();
      const to = { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: 1 - ((event.clientY - box.top) / box.height) * 2 };
      if (hand) sweep(hand, to);
      hand = to;
    },
    { signal, passive: true },
  );
  // A finger that lands somewhere else has not crossed what lies between.
  addEventListener("pointerdown", () => (hand = null), { signal, passive: true });
  document.addEventListener("pointerleave", () => (hand = null), { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      gl = null;
      canvas.style.opacity = "0";
    },
    { signal },
  );
  canvas.addEventListener("webglcontextrestored", start, { signal });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    hand = null;
    play();
  });
  seen.observe(scene);
  const resized = new ResizeObserver(() => {
    size();
    if (!raf) play();
  });
  resized.observe(scene);
  start();

  return {
    set(next: View) {
      view = next;
      moved = true;
      play();
    },
    stop() {
      cancelAnimationFrame(raf);
      events.abort();
      seen.disconnect();
      resized.disconnect();
      // Browsers allow only a few contexts at once: hand this one back.
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
