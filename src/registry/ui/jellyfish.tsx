"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Jellyfish in deep water, in 3D. They swim about, push themselves on with every beat, and trail their frilled
// arms and tentacles along the way they came. Touch one with the cursor and a wave of living light runs through it. Anything inside sits on top.
export function Jellyfish({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountJellies(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[linear-gradient(#07395c,#04182f_45%,#010610)] ${className}`}>
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { cos, exp, floor, hypot, max, min, sin, sqrt } = Math;

const LINKS = 12; // joints in the line that arms and tentacles follow
const LINK = 0.62; // from one joint to the next, for a bell with a radius of 1
const FLASH = 5; // seconds a wave of light takes
const SNOW = 420; // specks in the water

// Roughly where each starts: "x" and "y" are shares of half the page, from its middle, and "z" is how far away. "size" is the
// radius of the bell, "way" the angle it sets off at, "tint" its colour from rose to blue, and "pace" its beats a second.
// The first is the large one in front.
const JELLIES = [
  { x: 0.4, y: 0.16, z: 9, size: 1.22, way: 0.5, tint: 0.12, pace: 0.4 },
  { x: 0.84, y: 0.55, z: 12.5, size: 0.8, way: -0.7, tint: 0.75, pace: 0.55 },
  { x: -0.02, y: 0.62, z: 15, size: 0.9, way: 0.9, tint: 0.4, pace: 0.5 },
  { x: -0.8, y: -0.45, z: 16, size: 0.95, way: -0.5, tint: 0.95, pace: 0.5 },
  { x: 0.86, y: -0.3, z: 19, size: 1.1, way: 0.6, tint: 0.2, pace: 0.44 },
  { x: 0.1, y: -0.5, z: 23, size: 1.05, way: -1, tint: 0.85, pace: 0.46 },
  { x: -0.42, y: 0.7, z: 26, size: 1.15, way: 1.1, tint: 0.55, pace: 0.42 },
  { x: 0.55, y: 0.82, z: 28, size: 1.1, way: -1.2, tint: 0.3, pace: 0.45 },
  { x: -0.62, y: 0.15, z: 30, size: 1.2, way: 0.3, tint: 0.7, pace: 0.4 },
];

const COMMON = `#version 300 es
precision highp float;
precision highp int;
uniform float uTime;
uniform vec3 uView; // how much of the page a unit takes, across and up, at a distance of 1, and its height in pixels
uniform mat3 uTurn;
uniform vec4 uPlace; // where the jelly is, and its size
uniform float uBeat; // how many times it has beaten
uniform float uSeed;
uniform float uTint;
uniform float uFlash; // seconds since it was touched

float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
float hash3(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1, 0, 0)), f.x), mix(hash3(i + vec3(0, 1, 0)), hash3(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash3(i + vec3(0, 0, 1)), hash3(i + vec3(1, 0, 1)), f.x), mix(hash3(i + vec3(0, 1, 1)), hash3(i + 1.), f.x), f.y), f.z);
}
// The open water, by height on the page from 0 to 1. A little light still comes down from far above.
vec3 water(vec2 at) {
  vec3 c = mix(vec3(.002, .010, .028), vec3(.006, .052, .115), smoothstep(-.05, .62, at.y));
  return mix(c, vec3(.022, .20, .33), smoothstep(.45, 1.25, at.y + .16 * (1. - abs(at.x - .58) * 2.)));
}
`;

const SHAPES = `
// One beat: a quick squeeze and a slow release.
float squeeze(float beat) {
  float f = fract(beat);
  return f < .32 ? sin(f / .32 * 1.5708) * sin(f / .32 * 1.5708) : cos((f - .32) / .68 * 1.5708) * cos((f - .32) / .68 * 1.5708);
}
// The bell, with a radius of 1. "s" runs from the top (0) over the outside to the rim (1), and back up the inside (2).
vec3 bell(float s, float a, float beat) {
  float k = max(s > 1. ? 2. - s : s, 0.), inside = smoothstep(1., 1.25, s);
  float c = squeeze(beat - .2 * k), edge = smoothstep(.6, 1., k);
  // At rest it is a wide dome. As it closes it grows tall, and the rim draws in last.
  float th = k * mix(1.62, 1.86, c);
  float r = pow(sin(th), .94) * (1.03 - .34 * c * k * k) + .05 * (1. - c) * edge;
  float y = cos(th) * mix(.70, .94, c) - .10 * k * k;
  // The skin is drawn in along sixteen ribs, and the rim between them hangs in soft flaps.
  float flap = abs(sin(a * 8.));
  r *= 1. - .030 * k * k * pow(1. - flap, 3.);
  y -= edge * edge * (.085 * pow(flap, .75) + .030 * sin(a * 3. + uTime * .9 + uSeed) + .018 * sin(a * 7. - uTime * 1.3));
  r *= 1. + .018 * sin(a * 2. + uTime * .5 + uSeed) + .022 * edge * sin(a * 5. + uTime * .8);
  r *= 1. - .055 * inside * (1. - .8 * edge);
  y -= .075 * inside * (1. - k * k);
  return vec3(cos(a) * r, y, sin(a) * r);
}
// What hangs in the water sways more the longer it is. "d" is the length down from the bell.
vec3 sway(float d, float n) {
  float t = uTime, w = d * .075 / (1. + d * .08);
  return w * vec3(sin(d * 1.5 - t * .8 + n) + .4 * sin(d * 3.1 - t * 1.3 + n * 2.3), 0., cos(d * 1.4 - t * .7 + n * 1.4) + .4 * sin(d * 2.8 - t * 1.2 + n * 3.1));
}
vec3 toWorld(vec3 p) { return uTurn * p * uPlace.w + uPlace.xyz; }
// The line that all of it trails along, joint by joint from the bell, and which way is sideways at each.
uniform vec3 uSpine[${LINKS}], uSide[${LINKS}];
// Takes a point below the bell, given as if it hung straight down, to where the line has gone.
vec3 trail(vec3 p) {
  float f = clamp(-p.y / ${LINK}, 0., ${LINKS - 1}. - .001);
  int i = int(f);
  f -= float(i);
  vec3 b = uSpine[i], c = uSpine[i + 1];
  vec3 a = i > 0 ? uSpine[i - 1] : -c, d = i < ${LINKS - 2} ? uSpine[i + 2] : 2. * c - b;
  vec3 at = .5 * (2. * b + (c - a) * f + (2. * a - 5. * b + 4. * c - d) * f * f + (3. * b - a - 3. * c + d) * f * f * f);
  vec3 up = -normalize((c - a) + 2. * (2. * a - 5. * b + 4. * c - d) * f + 3. * (3. * b - a - 3. * c + d) * f * f);
  vec3 side = mix(uSide[i], uSide[i + 1], f);
  side = normalize(side - up * dot(side, up));
  return uPlace.xyz + uPlace.w * (at + side * p.x + cross(side, up) * p.z + up * max(p.y, 0.));
}
vec4 toPage(vec3 w) { return vec4(w.xy * uView.xy, -w.z * .98 - .2, -w.z); }
`;

const LIGHT = `
// Rose, through lilac, to blue. "deep" is where the skin is thick, "pale" where light comes through.
vec3 deep() { return mix(mix(vec3(.86, .16, .30), vec3(.52, .20, .72), smoothstep(0., .5, uTint)), vec3(.10, .34, .86), smoothstep(.45, 1., uTint)); }
vec3 pale() { return mix(mix(vec3(1., .66, .62), vec3(.86, .68, 1.), smoothstep(0., .5, uTint)), vec3(.52, .82, 1.), smoothstep(.45, 1., uTint)); }
// The wave of light a touch sets off: "way" is how far from the top of the bell, along the skin.
vec3 alarm(float way, float spark) {
  if (uFlash > ${FLASH}.) return vec3(0.);
  float front = uFlash * 1.7, gone = 1. - uFlash / ${FLASH}.;
  float o = front - way;
  float wave = o < 0. ? exp(-o * o * 18.) : exp(-o * .95);
  return mix(vec3(.04, .34, 1.), vec3(.16, .85, 1.), exp(-abs(o) * 2.5)) * wave * gone * (1.1 + spark);
}
// The further away, the more it is lost in the water.
vec4 sink(vec3 c, float a, vec3 glow, float far, vec2 page) {
  float haze = 1. - exp(-max(0., far - 6.) * .062);
  a *= 1. - .45 * haze;
  return vec4(mix(c, water(page) * 1.7 + vec3(0., .012, .03), haze) * a + glow * (1. - haze * .55), a);
}
`;

const WATER_VERT = `${COMMON}
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;
const WATER_FRAG = `${COMMON}
uniform vec2 uRes;
uniform vec4 uHalo[${JELLIES.length}]; // the light around each: where on the page, how wide, how strong
uniform float uHaloBlue[${JELLIES.length}];
out vec4 colour;
void main() {
  vec2 at = gl_FragCoord.xy / uRes, p = vec2((at.x - .5) * uRes.x / uRes.y, at.y);
  vec3 c = water(at);
  // Faint shafts from far above, and slow clouds in the water.
  vec2 o = p - vec2(.18, 1.9);
  float ray = noise(vec3(atan(o.x, -o.y) * 17., uTime * .07, 1.)) * noise(vec3(atan(o.x, -o.y) * 39., uTime * .1, 7.));
  c += vec3(.012, .085, .13) * smoothstep(.18, .75, ray) * smoothstep(.15, 1.1, at.y);
  c *= .84 + .32 * noise(vec3(p * 2.6 + vec2(uTime * .02, -uTime * .03), uTime * .04));
  for (int i = 0; i < ${JELLIES.length}; i++) {
    vec2 d = (p - uHalo[i].xy) / uHalo[i].z;
    float glow = exp(-dot(d, d) * 1.1);
    c += (vec3(.030, .075, .115) + vec3(.02, .16, .26) * uHaloBlue[i]) * glow * uHalo[i].w;
  }
  colour = vec4(c + (hash3(vec3(gl_FragCoord.xy, 3.)) - .5) * .006, 1.);
}`;

const BELL_VERT = `${COMMON}${SHAPES}
uniform ivec2 uGrid;
out vec3 vSkin, vNormal, vWorld;
out vec2 vAt;
void main() {
  int row = gl_VertexID / (uGrid.x + 1), col = gl_VertexID % (uGrid.x + 1);
  float s = 2. * float(row) / float(uGrid.y), a = 6.2831853 * float(col) / float(uGrid.x);
  float near = clamp(s, .012, 1.978);
  vec3 p = bell(near, a, uBeat);
  vec3 down = bell(near + .01, a, uBeat) - p, round_ = bell(near, a + .01, uBeat) - p;
  vNormal = uTurn * cross(round_, down);
  vSkin = bell(near, a, .75);
  vWorld = toWorld(row == 0 || row == uGrid.y ? vec3(0., p.y, 0.) : p);
  vAt = vec2(s, a);
  gl_Position = toPage(vWorld);
}`;
const BELL_FRAG = `${COMMON}${LIGHT}
uniform vec2 uRes;
in vec3 vSkin, vNormal, vWorld;
in vec2 vAt;
out vec4 colour;
void main() {
  float s = vAt.x > 1. ? 2. - vAt.x : vAt.x, a = vAt.y, inside = step(1., vAt.x);
  vec3 n = normalize(vNormal), v = normalize(-vWorld);
  float face = abs(dot(n, v)), thin = pow(1. - face, 2.4);
  if (dot(n, v) < 0.) n = -n;

  float grain = noise(vSkin * 5. + uSeed), fine = noise(vSkin * 30.), dots = noise(vSkin * 44. + 5.);
  float top = .5 + .5 * n.y, rim = smoothstep(.93, 1., s), lower = smoothstep(.25, 1., s);
  float flap = abs(sin(a * 8.)), rib = pow(1. - flap, 9.) * smoothstep(.16, .5, s);
  vec3 dark = deep(), light = pale(), c, glow;
  float alpha;
  if (inside > .5) {
    // The inside glows from its middle: a stomach with four petals, and canals that fork on their way to the rim.
    float quarter = mod(a + uSeed, 1.5707963) - .7853982;
    vec2 petal = vec2(s * cos(quarter) - .225, s * sin(quarter) * 1.05);
    float leaf = length(petal) - .108 + .05 * (grain - .5);
    float ring = smoothstep(.05, .0, abs(leaf)) * smoothstep(-.10, .02, petal.x) * (.55 + .6 * fine), full = smoothstep(.04, -.09, leaf);
    float heart = exp(-s * s * 9.);
    float canal = pow(abs(cos(a * 16. + .5 * sin(s * 9.) + .5 * (grain - .5))), 26.) * smoothstep(.34, .55, s) * (1. - rim);
    float muscle = (.5 + .5 * sin(s * 95. + fine * 2.)) * smoothstep(.5, .75, s) * (1. - rim);
    c = mix(light, dark, .25 + .55 * lower * (.6 + .6 * grain));
    c = mix(c, vec3(1., .93, .86), .65 * ring + .25 * canal);
    alpha = .05 + .16 * lower * grain + .26 * thin + .22 * ring + .10 * full + .12 * canal + .05 * muscle + .22 * rib;
    glow = light * (.20 * heart + .08 * ring + .07 * full + .035 * canal) * (.7 + .5 * fine);
    glow += alarm(s, 1.4 * canal + 1.4 * ring + .8 * muscle) * (.26 + .4 * thin);
  } else {
    // The outside: clear in the middle, bright where it is seen edge on, with ribs and a rim of a deeper colour.
    float edge = pow(1. - face, 2.1), rimmed = pow(1. - face, 5.);
    float freckle = smoothstep(.66, .78, dots) * smoothstep(.95, .7, s);
    c = mix(light, dark, clamp(.15 + .55 * lower + .5 * rib - .5 * edge * top, 0., 1.));
    c = mix(c, light * 1.1, .6 * rim);
    c *= .55 + .65 * top + .35 * edge;
    alpha = .045 + .10 * lower * (.5 + grain) + .38 * edge + .30 * rib + .20 * freckle * (.4 + edge) + .34 * rim;
    float wet = pow(max(dot(n, normalize(vec3(-.35, .9, .35) + v)), 0.), 26.) * (.45 + .75 * grain);
    glow = vec3(.62, .86, 1.) * (wet * .16 + rimmed * top * .42) + light * (.13 * edge + .10 * rim * flap);
    glow += alarm(s, 1.2 * rib + 1.6 * rim) * (.12 + .5 * edge);
  }
  colour = sink(c, min(alpha, .96), glow, -vWorld.z, gl_FragCoord.xy / uRes);
}`;

const ARM_VERT = `${COMMON}${SHAPES}
uniform ivec2 uGrid;
out vec3 vNormal, vWorld;
out vec3 vAt; // down, across, which one
vec3 arm(float u, float v, float n) {
  // Four long arms close together, and four short ones that fill the space under the bell.
  float small = step(3.5, n), d = u * mix(3.7 + 1.5 * hash(n + uSeed), 1.6 + .5 * hash(n + uSeed), small);
  float a = n * 1.5708 + small * .785 + uSeed, twist = a + d * 1.5 + .5 * sin(d * 1.3 - uTime * .4 + n * 2.);
  // The beat of the bell arrives later the further down.
  float c = squeeze(uBeat - .1 - d * .16), out_ = .10 + .05 * small + .05 * sin(d * 1.1 + n);
  vec3 p = vec3(cos(a) * out_, .30 - d * (1. - .03 * c), sin(a) * out_) + sway(d, n * .35 + uSeed);
  float wide = (.10 + .23 * smoothstep(0., .16, u)) * pow(1. - u, .7) * (.85 + .2 * sin(d * 2.7 + n * 4.)) * mix(1., .85, small);
  vec3 side = vec3(cos(twist), 0., sin(twist)), face = vec3(-sin(twist), 0., cos(twist));
  // Ruffles: the hems wave to and fro, in small waves on top of large ones, and the middle lies still.
  float hem = v * v, way = v < 0. ? 0. : 2.1;
  float wave = sin(d * 10.5 + way + n + 1.2 * sin(d * 2.3 + n) - uTime * .9);
  float small_ = sin(d * 25. + way * 2. + n * 3. + 1.1 * sin(d * 4.1) - uTime * 1.3);
  p += side * v * wide * (1. + .10 * hem * small_) + face * hem * wide * (.72 * wave + .20 * small_);
  return p;
}
void main() {
  int row = gl_VertexID / (uGrid.x + 1), col = gl_VertexID % (uGrid.x + 1);
  float u = float(row) / float(uGrid.y), v = 2. * float(col) / float(uGrid.x) - 1., n = float(gl_InstanceID);
  vec3 p = arm(u, v, n);
  vWorld = trail(p);
  vNormal = cross(trail(arm(u + .002, v, n)) - vWorld, trail(arm(u, v + .03, n)) - vWorld);
  vAt = vec3(u, v, n);
  gl_Position = toPage(vWorld);
}`;
const ARM_FRAG = `${COMMON}${LIGHT}
uniform vec2 uRes;
in vec3 vNormal, vWorld;
in vec3 vAt;
out vec4 colour;
void main() {
  vec3 n = normalize(vNormal), v = normalize(-vWorld);
  float face = abs(dot(n, v)), thin = pow(1. - face, 1.5), hem = abs(vAt.y), small = step(3.5, vAt.z);
  vec3 at = vec3(vAt.x * 40., vAt.y * 2.4, vAt.z * 9. + uSeed);
  float lace = noise(at), fine = noise(at * vec3(5., 4., 1.));
  // Sheer, with a fine bright hem and a denser cord down the middle.
  float line = smoothstep(.80, .97, hem), cord = smoothstep(.30, .0, hem), below = 1. - vAt.x;
  vec3 c = mix(mix(pale(), deep(), .55 * cord + .25 * lace), vec3(1., .95, .93), .30 + .45 * line);
  c *= .55 + .30 * abs(n.y) + .60 * thin;
  float alpha = .11 + .34 * thin + .40 * line + .22 * cord + .12 * lace;
  alpha *= smoothstep(1., .45, vAt.x) * smoothstep(0., .06, vAt.x) * (.75 + .4 * fine);
  vec3 glow = pale() * (.05 + .16 * thin + .14 * line) * below * below * smoothstep(0., .06, vAt.x);
  glow += alarm(.6 + vAt.x * mix(4.4, 2.2, small), 1.2 * line) * (.10 + .35 * thin + .35 * line) * smoothstep(1., .5, vAt.x);
  colour = sink(c, min(alpha, .92), glow, -vWorld.z, gl_FragCoord.xy / uRes);
}`;

const LINE_VERT = `${COMMON}${SHAPES}
uniform ivec2 uGrid;
uniform float uCount;
out vec4 vAt; // down, across, how much of its pixel it fills, which one
out float vFar;
vec3 line(float u, float n) {
  float grow = hash(n * 1.7 + uSeed), d = u * (2.6 + 4. * grow), a = 6.2831853 * (n + .5) / uCount;
  // Each point hangs from where the rim was a moment ago, so every beat travels down.
  vec3 p = bell(1., a, uBeat - d * .17);
  // Together they close in behind the bell, as the water does.
  p.xz *= mix(1., .34 + .3 * grow, 1. - exp(-d * .75));
  p.y -= d;
  p += sway(d, uSeed + n * .4) * (1. + grow);
  float curl = .022 * smoothstep(.4, 3., d);
  p.x += curl * sin(d * (6. + 4. * grow) - uTime * 1.3 + n * 2.4);
  p.z += curl * cos(d * (5. + 5. * grow) - uTime * 1.1 + n * 1.9);
  return p;
}
// It leaves the rim exactly where the rim is.
vec3 hangs(float u, float n) {
  vec3 p = line(u, n);
  return mix(toWorld(p), trail(p), smoothstep(0., .12, u));
}
void main() {
  int row = gl_VertexID / 2;
  float side = float(gl_VertexID % 2) * 2. - 1., u = float(row) / float(uGrid.y), n = float(gl_InstanceID);
  vec3 w = hangs(u, n), ahead = hangs(u + .004, n);
  vec4 here = toPage(w), next = toPage(ahead);
  vec2 page = vec2(uView.y / uView.x, 1.);
  vec2 way = normalize((next.xy / next.w - here.xy / here.w) * page + 1e-6);
  float pixel = 2. / uView.z;
  float wide = .0062 * uPlace.w * mix(1.1, .3, u) * (.45 + .9 * hash(n + .4)) * uView.y / here.w, drawn = max(wide, pixel * .8);
  here.xy += vec2(-way.y, way.x) / page * side * drawn * here.w;
  vAt = vec4(u, side, wide / drawn, n);
  vFar = -w.z;
  gl_Position = here;
}`;
const LINE_FRAG = `${COMMON}${LIGHT}
uniform vec2 uRes;
in vec4 vAt;
in float vFar;
out vec4 colour;
void main() {
  float bead = noise(vec3(vAt.x * 260., vAt.w * 7., uSeed)), core = 1. - vAt.y * vAt.y;
  vec3 c = mix(deep(), pale(), .45 + .35 * core * bead) * mix(1.05, .5, vAt.x);
  float alpha = (.2 + .6 * core) * vAt.z * smoothstep(1., .25, vAt.x) * .75;
  vec3 glow = alarm(1. + vAt.x * 6., 2.2 * smoothstep(.55, .8, bead)) * core * vAt.z * .9 * smoothstep(1., .6, vAt.x);
  colour = sink(c, alpha, glow, vFar, gl_FragCoord.xy / uRes);
}`;

const SNOW_VERT = `${COMMON}
out vec2 vLook; // how bright, how sharp
void main() {
  float n = float(gl_VertexID), z = 2.2 + 20. * hash(n) * hash(n + .5), s = hash(n + .3);
  vec2 half_ = z / uView.xy * 1.1;
  // It sinks, and comes back in at the top.
  vec2 p = vec2(hash(n + .1), hash(n + .2)) + vec2(.006 * uTime * (s - .3), -uTime * (.05 + .06 * s) / half_.y);
  p = (fract(p) * 2. - 1.) * half_ + .12 * vec2(sin(uTime * .3 + n), cos(uTime * .23 + n * 1.7));
  gl_Position = vec4(p * uView.xy, 0., z);
  float blur = abs(1. / z - 1. / 8.), size = (.006 + .016 * s * s * s) / z + blur * .028;
  gl_PointSize = clamp(size * uView.y * uView.z * .5, 1.5, 46.);
  vLook = vec2((.08 + .42 * s * s) * mix(1., .09, smoothstep(.02, .3, blur)) * exp(-z * .05), smoothstep(.16, .0, blur));
}`;
const SNOW_FRAG = `${COMMON}
in vec2 vLook;
out vec4 colour;
void main() {
  float d = length(gl_PointCoord - .5) * 2.;
  colour = vec4(vec3(.42, .70, .86) * vLook.x * smoothstep(1., mix(.55, 0., vLook.y), d), 0.);
}`;

// Bright parts bleed into the water around them: the scene is shrunk, blurred both ways, and laid over itself.
const BLUR_FRAG = `${COMMON}
uniform vec2 uRes;
uniform vec2 uStep;
uniform sampler2D uScene;
out vec4 colour;
void main() {
  vec2 at = gl_FragCoord.xy / uRes;
  vec3 c = vec3(0.);
  float sum = 0.;
  for (int i = -6; i <= 6; i++) {
    float w = exp(-float(i * i) / 14.);
    vec3 one = texture(uScene, at + uStep * float(i)).rgb;
    c += w * (uStep.y == 0. ? one * smoothstep(.12, .75, max(one.r, max(one.g, one.b))) : one);
    sum += w;
  }
  colour = vec4(c / sum, 1.);
}`;
const LAST_FRAG = `${COMMON}
uniform vec2 uRes;
uniform sampler2D uScene;
uniform sampler2D uGlow;
out vec4 colour;
void main() {
  vec2 at = gl_FragCoord.xy / uRes;
  vec3 c = texture(uScene, at).rgb, glow = texture(uGlow, at).rgb;
  c = 1. - (1. - c) * (1. - min(glow * .62, 1.));
  // Fine grain, so the long fades show no bands.
  colour = vec4(c + (hash3(vec3(gl_FragCoord.xy, fract(uTime) * 61.)) - .5) * .014, 1.);
}`;

function makePainter(gl: WebGL2RenderingContext) {
  const build = (vert: string, frag: string) => {
    const program = gl.createProgram()!;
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
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
      const logs = gl.getAttachedShaders(program)!.map((shader) => gl.getShaderInfoLog(shader));
      throw new Error(`Jellyfish: shader failed ${gl.getProgramInfoLog(program)} ${logs.join(" ")}`);
    }
    const found = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!found.has(name)) found.set(name, gl.getUniformLocation(program, name));
      return found.get(name)!;
    };
    return { program, at };
  };
  // A sheet of so many cells. The shaders work out where each corner goes from its number alone.
  const sheet = (cols: number, rows: number) => {
    const index: number[] = [];
    for (let row = 0; row < rows; row++)
      for (let col = 0; col < cols; col++) {
        const i = row * (cols + 1) + col,
          below = i + cols + 1;
        index.push(i, below, i + 1, i + 1, below, below + 1);
      }
    const vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index), gl.STATIC_DRAW);
    return { vao, cols, rows, count: index.length };
  };

  const water = build(WATER_VERT, WATER_FRAG),
    bell = build(BELL_VERT, BELL_FRAG),
    arm = build(ARM_VERT, ARM_FRAG),
    line = build(LINE_VERT, LINE_FRAG),
    snow = build(SNOW_VERT, SNOW_FRAG),
    blur = build(WATER_VERT, BLUR_FRAG),
    finish = build(WATER_VERT, LAST_FRAG);
  const empty = gl.createVertexArray();
  // Fine sheets for the near ones, coarse ones for those far away.
  const sheets = [
    { bell: sheet(192, 72), arm: sheet(16, 260), line: sheet(1, 160) },
    { bell: sheet(128, 40), arm: sheet(10, 130), line: sheet(1, 80) },
  ];
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // The scene is drawn smooth-edged on one surface, copied to a picture, and blurred in two small ones.
  const smooth = gl.createFramebuffer(),
    edges = gl.createRenderbuffer();
  const pictures = [0, 1, 2].map(() => ({ frame: gl.createFramebuffer(), texture: gl.createTexture(), width: 0, height: 0 }));
  const fit = (width: number, height: number) => {
    if (pictures[0].width === width && pictures[0].height === height) return;
    gl.bindRenderbuffer(gl.RENDERBUFFER, edges);
    gl.renderbufferStorageMultisample(gl.RENDERBUFFER, min(4, gl.getParameter(gl.MAX_SAMPLES)), gl.RGBA8, width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, edges);
    pictures.forEach((one, i) => {
      one.width = i ? max(1, width >> 2) : width;
      one.height = i ? max(1, height >> 2) : height;
      gl.bindTexture(gl.TEXTURE_2D, one.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, one.width, one.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.bindFramebuffer(gl.FRAMEBUFFER, one.frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, one.texture, 0);
    });
  };

  return (time: number, view: number[], jellies: Jelly[]) => {
    const { width, height } = gl.canvas;
    fit(width, height);
    gl.bindFramebuffer(gl.FRAMEBUFFER, smooth);
    gl.viewport(0, 0, width, height);
    const start = ({ program, at }: typeof water) => {
      gl.useProgram(program);
      gl.uniform1f(at("uTime"), time);
      gl.uniform3fv(at("uView"), view);
      gl.uniform2f(at("uRes"), width, height);
    };

    gl.disable(gl.BLEND);
    start(water);
    gl.uniform4fv(water.at("uHalo"), jellies.flatMap((one) => one.halo));
    gl.uniform1fv(water.at("uHaloBlue"), jellies.map((one) => (one.flash < FLASH ? min(1, one.flash * 3) * (1 - one.flash / FLASH) : 0)));
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.BLEND);
    for (const one of jellies) {
      const shape = sheets[one.place[2] > -13 ? 0 : 1];
      const part = (kind: typeof water, { vao, cols, rows, count }: ReturnType<typeof sheet>, copies: number, from = 0, share = 1) => {
        start(kind);
        gl.uniformMatrix3fv(kind.at("uTurn"), false, one.turn);
        gl.uniform4fv(kind.at("uPlace"), one.place);
        gl.uniform1f(kind.at("uBeat"), one.beat);
        gl.uniform1f(kind.at("uSeed"), one.seed);
        gl.uniform1f(kind.at("uTint"), one.tint);
        gl.uniform1f(kind.at("uFlash"), one.flash);
        gl.uniform3fv(kind.at("uSpine"), one.spine);
        gl.uniform3fv(kind.at("uSide"), one.sides);
        gl.uniform2i(kind.at("uGrid"), cols, rows);
        gl.uniform1f(kind.at("uCount"), copies);
        gl.bindVertexArray(vao);
        gl.drawElementsInstanced(gl.TRIANGLES, count * share, gl.UNSIGNED_SHORT, count * from * 2, copies);
      };
      // The first half of the sheet is the outer shell and the second half the inner one, which faces the other way.
      const shell = (inner: number, side: number) => {
        gl.enable(gl.CULL_FACE);
        gl.cullFace(side);
        part(bell, shape.bell, 1, inner / 2, 0.5);
        gl.disable(gl.CULL_FACE);
      };
      // From back to front: the far wall of the bell, what hangs in it, and the near wall.
      shell(0, gl.BACK);
      shell(1, gl.FRONT);
      part(line, shape.line, 40);
      part(arm, shape.arm, 8);
      shell(1, gl.BACK);
      shell(0, gl.FRONT);
    }
    start(snow);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.POINTS, 0, SNOW);

    gl.disable(gl.BLEND);
    const [scene, wide, tall] = pictures;
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, smooth);
    gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, scene.frame);
    gl.blitFramebuffer(0, 0, width, height, 0, 0, width, height, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const reach = 0.0034; // of the height, between two samples
    for (const [from, to, step] of [
      [scene, wide, [(reach * height) / width, 0]],
      [wide, tall, [0, reach]],
    ] as const) {
      start(blur);
      gl.bindFramebuffer(gl.FRAMEBUFFER, to.frame);
      gl.viewport(0, 0, to.width, to.height);
      gl.uniform2f(blur.at("uRes"), to.width, to.height);
      gl.uniform2f(blur.at("uStep"), step[0], step[1]);
      gl.bindTexture(gl.TEXTURE_2D, from.texture);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    start(finish);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    gl.uniform1i(finish.at("uGlow"), 1);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, tall.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, scene.texture);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

type Vec = [x: number, y: number, z: number];
const add = (a: Vec, b: Vec, share = 1): Vec => [a[0] + b[0] * share, a[1] + b[1] * share, a[2] + b[2] * share];
const dot = (a: Vec, b: Vec) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a: Vec): Vec => add([0, 0, 0], a, 1 / (sqrt(dot(a, a)) || 1));
const cross = (a: Vec, b: Vec): Vec => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// One that swims: it turns slowly towards a spot on the page, and picks another once it is there, at random. For each
// stretch it also picks how lively it is and which way it strays. "beat" counts the beats of its bell.
type Swimmer = { at: Vec; up: Vec; side: Vec; goal: Vec; until: number; joints: Vec[]; beat: number; lively: number; stray: number };

type Jelly = {
  place: number[]; // where it is, and its size
  turn: number[];
  spine: number[]; // the joints its arms follow, from the bell, and which way is sideways at each
  sides: number[];
  halo: number[];
  beat: number;
  seed: number;
  tint: number;
  flash: number;
};

function mountJellies(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false });
  if (!gl) return; // the plain water stays
  main.append(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = makePainter(gl);
  let time = 0,
    last = 0,
    raf = 0,
    visible = false;
  let view = [1, 1, 1]; // see uView
  let next = 5; // when one lights up by itself
  const touched = JELLIES.map(() => -99);

  let swimmers: Swimmer[] = [];
  const roll = (from: number, to: number) => from + (to - from) * Math.random();
  const narrow = () => view[0] > view[1]; // a tall page
  const onPage = (x: number, y: number, z: number): Vec => [(x * z) / view[0], (y * z) / view[1], -z];

  // Somewhere else to swim to: of a few spots, the one with the most room around it. The large one keeps to the
  // right, or to the upper half of a tall page, clear of the text.
  function spot(i: number) {
    let best: Vec = [0, 0, 0],
      most = -1;
    for (let n = 0; n < 6; n++) {
      const x = i ? roll(-0.95, 0.95) : narrow() ? roll(-0.45, 0.45) : roll(-0.02, 0.74),
        y = narrow() ? (i ? roll(-0.05, 0.8) : roll(0.1, 0.5)) : i ? roll(-0.75, 0.75) : roll(-0.42, 0.42);
      const room = min(9, ...swimmers.map(({ at }) => hypot((x + (at[0] * view[0]) / at[2]) * (view[1] / view[0]), y + (at[1] * view[1]) / at[2])));
      if (room <= most) continue;
      most = room;
      best = onPage(x, y, JELLIES[i].z * roll(0.88, 1.2));
    }
    return best;
  }

  function swim(step: number) {
    time += step;
    swimmers.forEach((one, i) => {
      const { size, pace } = JELLIES[i];
      if (time > one.until || hypot(one.goal[0] - one.at[0], one.goal[1] - one.at[1]) < size) {
        one.goal = spot(i);
        one.until = time + roll(8, 20);
        one.lively = roll(0.65, 1.4);
        one.stray = roll(-1, 1);
      }
      // It would rather swim up than down, unless it is high up already, and keeps clear of the others as they lie on the page.
      const wish = add(unit(add(one.goal, one.at, -1)), [0, 0.25 - 0.6 * max(0, (one.at[1] * view[1]) / -one.at[2]), 0]);
      // Nobody swims in a straight line.
      const veer = one.stray * sin(time * 0.6 + i * 2.1);
      wish[0] += one.up[1] * veer * 0.7;
      wish[1] -= one.up[0] * veer * 0.7;
      wish[2] += 0.35 * one.stray * cos(time * 0.37 + i);
      swimmers.forEach((other, j) => {
        if (j === i) return;
        const far = one.at[2] / other.at[2];
        const dx = one.at[0] - other.at[0] * far,
          dy = one.at[1] - other.at[1] * far,
          room = 2.2 * (size + JELLIES[j].size * far),
          gap = hypot(dx, dy) || 1;
        if (gap >= room) return;
        // The large one gives way to nobody.
        const give = (i ? 1.8 : 0.25) * (1 - gap / room);
        wish[0] += (dx / gap) * give;
        wish[1] += (dy / gap) * give;
      });
      one.up = unit(add(one.up, wish, 1 - exp(-step * (i || narrow() ? 0.8 : 0.5))));
      one.side = add(one.side, cross(one.up, one.side), step * 0.08); // and it slowly spins
      one.side = unit(add(one.side, one.up, -dot(one.side, one.up)));
      // Each beat shoots it forward, and then it glides.
      one.beat += step * pace * one.lively;
      const beat = one.beat % 1;
      const push = beat < 0.3 ? (beat / 0.3) ** 2 : exp((0.3 - beat) * 3);
      one.at = add(one.at, one.up, step * size * one.lively * (0.12 + (i ? 0.75 : 0.5) * push));
      // The arms follow, each joint pulled along by the one before it, and sink a little.
      const reach = LINK * size;
      let along = add([0, 0, 0], one.up, -1);
      one.joints = one.joints.reduce<Vec[]>((done, joint, j) => {
        if (!j) return [one.at];
        if (j > 1) along = unit(add(unit(add(add(joint, [0, -0.05 * step * j, 0]), done[j - 1], -1)), along, 1 - exp(-step * 0.8)));
        return [...done, add(done[j - 1], along, reach)];
      }, []);
    });
  }

  // Puts them where they start, with their arms already trailing.
  function begin() {
    time = 0;
    swimmers = [];
    swimmers = JELLIES.map((jelly, i) => {
      const { z, size } = jelly;
      const x = jelly.x + roll(-0.14, 0.14),
        y = jelly.y + roll(-0.14, 0.14),
        way = jelly.way + roll(-1, 1);
      const up: Vec = unit([sin(way), cos(way), roll(-0.25, 0.25)]);
      const at = narrow() ? onPage(i ? x : 0.1, i ? 0.35 + y * 0.6 : 0.42, z) : onPage(x, y, z);
      const joints = Array.from({ length: LINKS }, (_, j) => add(at, up, -j * LINK * size));
      return { at, up, side: unit(cross(up, [0, 0, 1])), goal: spot(i), until: roll(8, 20), joints, beat: roll(0, 1), lively: roll(0.65, 1.4), stray: roll(-1, 1) };
    });
    const from = swimmers.map((one) => one.at);
    for (let i = 0; i < 60; i++) swim(0.05);
    swimmers.forEach((one, i) => {
      const back = add(from[i], one.at, -1);
      one.at = from[i];
      one.joints = one.joints.map((joint) => add(joint, back));
    });
  }

  // What there is to paint, the furthest first.
  function shoal(): (Jelly & { i: number })[] {
    return swimmers
      .map((one, i) => {
        const { size, tint } = JELLIES[i];
        const back = cross(one.side, one.up),
          far = -one.at[2],
          up = view[1] / far / 2;
        let side = one.side;
        const sides = one.joints.map((joint, j) => {
          if (j) {
            const along = unit(add(joint, one.joints[j - 1], -1));
            side = unit(add(side, along, -dot(side, along)));
          }
          return side;
        });
        return {
          i,
          place: [...one.at, size],
          turn: [...one.side, ...one.up, ...back],
          spine: one.joints.flatMap((joint) => add([0, 0, 0], add(joint, one.at, -1), 1 / size)),
          sides: sides.flat(),
          halo: [one.at[0] * up, 0.5 + one.at[1] * up, size * 2.3 * up, exp(-max(0, far - 6) * 0.08)],
          beat: one.beat,
          seed: i * 2.7 + 0.6,
          tint,
          flash: time - touched[i],
        };
      })
      .sort((a, b) => a.place[2] - b.place[2]);
  }

  function draw() {
    if (canvas.width && canvas.height) paint?.(time, view, shoal());
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (last) swim(min(0.1, (now - last) / 1000));
    last = now;
    if (time > next) {
      const i = floor(Math.random() * JELLIES.length);
      if (time - touched[i] > FLASH) touched[i] = time;
      next = time + 7 + Math.random() * 6;
    }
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
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the threads look soft.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(2200000 / (W * H)));
    canvas.width = floor(W * ratio);
    canvas.height = floor(H * ratio);
    // A tall page sees more of the water above and below, so that the front one still fits.
    const up = 1 / max(0.42, (0.3 * H) / W);
    const was = swimmers.length ? narrow() : null;
    view = [(up * H) / W, up, canvas.height];
    if (was !== narrow()) begin();
    draw();
  }

  // Listens on the window, so they also feel a cursor over links and text.
  function move(event: PointerEvent) {
    const rect = main.getBoundingClientRect();
    if (!visible || !rect.width || calm.matches) return;
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) return;
    const x = ((event.clientX - rect.left) / rect.width) * 2 - 1,
      y = 1 - ((event.clientY - rect.top) / rect.height) * 2;
    const jellies = shoal();
    // The nearest one under the cursor: its bell, or the arms just below it.
    for (let i = jellies.length - 1; i >= 0; i--) {
      const { place, turn, i: which } = jellies[i],
        r = place[3];
      const dx = (x * -place[2]) / view[0] - place[0],
        dy = (y * -place[2]) / view[1] - place[1];
      const along = min(0, max(-1.8 * r, dx * turn[3] + dy * turn[4]));
      if (hypot(dx - turn[3] * along, dy - turn[4] * along) > r * (along < -r * 0.3 ? 0.6 : 1)) continue;
      if (time - touched[which] > FLASH * 0.6) touched[which] = time;
      return;
    }
  }

  const events = new AbortController();
  const { signal } = events;
  window.addEventListener("pointermove", move, { passive: true, signal });
  window.addEventListener("pointerdown", move, { passive: true, signal });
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
