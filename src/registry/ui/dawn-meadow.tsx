"use client";

import { useEffect, useRef, type ReactNode } from "react";

// First light in a mountain valley: a stone hut below a grey peak, autumn trees, and a meadow of poppies, daisies and
// clover that moves in the wind. All of it is drawn in code. Anything inside sits on top.
export function DawnMeadow({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);

  useEffect(() => mountMeadow(sceneRef.current!), []);

  return (
    <div
      className={`relative isolate w-full overflow-hidden bg-[linear-gradient(#b9c5cb,#e6d9d0_35%,#f3c9b4_62%,#5d6b34_66%,#1c2c1a)] ${className}`}
    >
      <div ref={sceneRef} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10" />
      {children}
    </div>
  );
}

const { cos, max, min, PI, round, sin, sqrt } = Math;

// The land never changes, so it is worked out once, strip by strip, and kept as a picture.
const MAP_STRIPS = 6; // one a frame, so the page never stalls
const STRIPS = MAP_STRIPS + 16;
const ACROSS = 2048; // the map of heights: directions we can look in,
const AWAY = 1024; // and steps of distance along each
const NEAR = 1.5;
const GROWTH = 6.55; // the last step is NEAR * e^GROWTH away
const BLADES = 34000;

// Lengths are in metres: x to the right, y up, z away from us. On screen, 1 is the height of a 4:3 view, from the horizon up.
const SHARED = `#version 300 es
precision highp float;
precision highp int;
uniform vec4 uView; // how wide and high the view is, and where its middle is
uniform float uReach; // how far to the side the map of heights goes, for each metre away
const float FOCAL = 1.1, EYE = 1.25, FAR = 1000.;
const vec3 SUN = normalize(vec3(.8, .33, .42));
float hash(vec2 p) {
  uvec2 q = uvec2(ivec2(p)) * uvec2(1597334677u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334677u;
  n ^= n >> 15; n *= 2246822519u; n ^= n >> 13;
  return float(n) / 4294967295.;
}
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float fbm(vec2 p, int octaves) {
  float sum = 0., size = .5;
  for (int i = 0; i < octaves; i++) { sum += size * noise(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; size *= .5; }
  return sum;
}
`;

const LAND = `
// The skyline of the peak: across and up.
const vec2 CREST[15] = vec2[](vec2(-1000, 300), vec2(-548, 318), vec2(-515, 316), vec2(-488, 328), vec2(-466, 300), vec2(-450, 336), vec2(-422, 350),
  vec2(-394, 362), vec2(-362, 366), vec2(-338, 352), vec2(-306, 300), vec2(-272, 250), vec2(-240, 210), vec2(-212, 170), vec2(-190, 0));
float crest(float x) {
  for (int i = 1; i < 15; i++) if (x < CREST[i].x) {
    vec2 a = CREST[i - 1], b = CREST[i];
    return mix(a.y, b.y, clamp((x - a.x) / (b.x - a.x), 0., 1.));
  }
  return 0.;
}
float ridged(float x) { return 1. - abs(2. * noise(vec2(x, 3.)) - 1.); }
float ramp(float d, float soft) { d = max(d, 0.); return d * d / (d + soft); }

// Height of the ground. kind: how much of it is bare rock. The hill on the right casts less shadow than it should, so that
// some sun reaches the valley.
float land(vec2 p, int octaves, float strong, out float rock) {
  float x = p.x, z = p.y;
  rock = 0.;
  float far = smoothstep(9., 48., z);
  float y = far * (-5. + 9. * smoothstep(120., 700., z)) + far * 5. * (fbm(p / 55., octaves) - .5) + .12 * (noise(p) - .5);
  vec2 yard = (p - vec2(-35, 76)) / vec2(26, 24);
  y += 4.2 * exp(-dot(yard, yard));
  float rough = fbm(p / 26. + 9., octaves) - .5;
  float left = -x - 24. - .19 * z + 14. * rough;
  y += .8 * ramp(left, 26.) * (1. + .3 * rough);
  float right = x - 26. - .1 * z + 22. * rough;
  y += strong * .52 * ramp(right, 34.) * (1. - smoothstep(560., 900., z)) * (1. + .5 * rough);
  // Stones on the slopes.
  float slope = smoothstep(4., 40., max(left, right)) * step(z, 640.);
  for (float size = 7.; size < 24.; size *= 2.6) {
    vec2 cell = floor(p / size), at = p / size - cell - .5;
    float luck = hash(cell + size);
    at -= .3 * (vec2(hash(cell + 31.), hash(cell + 57.)) - .5);
    at *= mat2(.8, .6, -.6, .8) * mat2(1., 0., 0., 1.6);
    float r = .1 + .2 * hash(cell + 11.);
    float up = 1. - dot(at, at) / (r * r) - .7 * (noise(p * 1.4) - .35);
    if (luck < .04 + .17 * slope * smoothstep(.42, .66, noise(p / 45.)) && z > 60. && up > 0.) { y += size * r * .75 * sqrt(up); rock = 1.; }
  }
  // The peak: a wall with deep upright folds.
  if (z > 640. && x < -150.) {
    float fold = 44. * ridged(x / 46.) + 20. * ridged(x / 17. + y * .01) + (octaves > 3 ? 8. * ridged(x / 6.5) : 0.);
    float wall = clamp((z - 730. + fold + 60. * (fbm(p / vec2(24, 40), octaves) - .5)) / 170., 0., 1.);
    wall = mix(wall, smoothstep(0., 1., wall), .5);
    float top = crest(x + 10. * (noise(vec2(x / 14., 1.)) - .5)) + 40. * (ridged(x / 23.) - .7) + 16. * (ridged(x / 8.) - .5) - 46. * noise(p / vec2(15, 34));
    top += 24.;
    float high = top * wall;
    if (high > y) { rock = smoothstep(0., 14., high - y); y = high; }
  }
  return y;
}
`;

// Reading the map: x is the height, y the height that casts shadows, z the steepest look up needed to see past this far.
const MAP = `
uniform highp sampler2D uMap;
uniform highp sampler2D uSight;
vec4 smoothly(sampler2D map, vec2 at) {
  at = clamp(at, vec2(0), vec2(${ACROSS - 1}, ${AWAY - 1}) - .001);
  ivec2 i = ivec2(at); vec2 f = at - vec2(i);
  return mix(mix(texelFetch(map, i, 0), texelFetch(map, i + ivec2(1, 0), 0), f.x),
    mix(texelFetch(map, i + ivec2(0, 1), 0), texelFetch(map, i + ivec2(1, 1), 0), f.x), f.y);
}
vec2 onMap(float x, float z) { return vec2((x / z / uReach * .5 + .5) * ${ACROSS}. - .5, log(max(z, ${NEAR}) / ${NEAR}) / ${GROWTH} * ${AWAY}. - .5); }
vec2 heights(vec2 p) { return smoothly(uMap, onMap(p.x, p.y)).xy; }
float ground(vec2 p) { return heights(p).x; }

const vec3 HUT = vec3(-33.5, -1.6, 76);
const mat2 TURN = mat2(.883, .469, -.469, .883);
// Cuts a ray with a shape made of flat sides. Returns how far, or -1.
float cut(vec3 o, vec3 d, vec3 half_, float eave, float pitch, float under, out vec3 normal) {
  vec4 side[7] = vec4[](vec4(1, 0, 0, half_.x), vec4(-1, 0, 0, half_.x), vec4(0, 0, 1, half_.z), vec4(0, 0, -1, half_.z),
    vec4(normalize(vec3(0, 1, pitch)), eave), vec4(normalize(vec3(0, 1, -pitch)), eave), vec4(0, -1, 0, under));
  float near = 0., far = 1e5;
  for (int i = 0; i < 7; i++) {
    float into = dot(side[i].xyz, d), out_ = side[i].w - dot(side[i].xyz, o);
    if (into < 0.) { if (out_ / into > near) { near = out_ / into; normal = side[i].xyz; } }
    else if (into > 0.) far = min(far, out_ / into);
    else if (out_ < 0.) return -1.;
  }
  return near < far && near > 0. ? near : -1.;
}
float hut(vec3 o, vec3 d, out vec3 normal, out bool roof) {
  o -= HUT; o.xz = TURN * o.xz; d.xz = TURN * d.xz;
  vec3 a = vec3(0), b = vec3(0);
  float walls = cut(o, d, vec3(4.3, 0, 2.7), 4.3, .8, 4., a), top = cut(o, d, vec3(4.75, 0, 3.5), 4.55, .8, -2.75, b);
  roof = top > 0. && (walls < 0. || top < walls);
  normal = roof ? b : a;
  normal.xz = normal.xz * TURN;
  return roof ? top : walls;
}

// Trees: where, how wide and high, and the colour of the leaves.
const int TREES = 8;
const vec4 TREE[TREES] = vec4[](vec4(29, 118, 7.6, 15.5), vec4(-21.5, 128, 5.6, 11.5), vec4(-16.4, 131, 3.6, 7.6), vec4(35, 262, 5.4, 13.),
  vec4(-14, 330, 6., 9.), vec4(-4, 350, 7., 11.), vec4(14, 340, 6., 8.), vec4(23, 330, 6., 8.));

float shade(vec3 at) {
  float light = 1.;
  for (float t = 1.2; t < 420.; t *= 1.19) {
    vec3 p = at + SUN * t;
    light = min(light, .5 + 9. * (p.y - heights(p.xz).y) / t);
    if (light < 0.) return 0.;
  }
  for (int i = 0; i < TREES; i++) {
    vec4 tree = TREE[i];
    vec3 size = vec3(tree.z, tree.w * .45, tree.z), o = (at - vec3(tree.x, ground(tree.xy) + tree.w * .51, tree.y)) / size, d = SUN / size;
    float along = -dot(o, d) / dot(d, d);
    if (along > 0.) light = min(light, smoothstep(.75, 1.1, length(o + d * along) + .3 * (noise(at.xz * 1.1) - .5)));
  }
  vec3 normal; bool roof;
  if (distance(at, HUT) < 40. && hut(at + SUN * .05, SUN, normal, roof) > 0.) light = 0.;
  return clamp(light, 0., 1.);
}

vec3 sky(vec2 p) {
  vec3 high = mix(vec3(.655, .75, .79), vec3(.86, .845, .83), smoothstep(-.7, .6, p.x));
  vec3 mid = mix(vec3(.87, .85, .83), vec3(.95, .87, .79), smoothstep(-.3, .6, p.x));
  vec3 low = mix(vec3(.95, .74, .7), vec3(.98, .8, .68), smoothstep(-.1, .5, p.x));
  vec3 colour = mix(low, mid, smoothstep(0., .27, p.y));
  colour = mix(colour, high, smoothstep(.2, .66, p.y));
  float glow = length((p - vec2(.62, .3)) * vec2(1., 1.25));
  return colour + vec3(.13, .09, .02) * .7 * exp(-glow * glow * 11.);
}
// From light to what the screen shows.
vec3 expose(vec3 light) { return pow(1. - exp(-light * 1.22), vec3(1. / 2.2)); }
vec3 haze(vec3 colour, float z, vec2 p) {
  return mix(colour, mix(vec3(.86, .68, .64), vec3(.97, .77, .6), smoothstep(-.1, .6, p.x)), 1. - exp(-max(z - 60., 0.) / 1900. * (1. + .7 * smoothstep(-.1, .4, p.x))));
}
`;

const MAP_PAINT = `
uniform vec2 uSize;
out vec4 colour;
void main() {
  float z = ${NEAR} * exp(gl_FragCoord.y / ${AWAY}. * ${GROWTH}), rock;
  vec2 p = vec2((gl_FragCoord.x / ${ACROSS}. * 2. - 1.) * uReach * z, z);
  vec2 both;
  for (int i = 0; i < 2; i++) both[i] = land(p, 4 - i, i == 0 ? 1. : .8, rock);
  colour = vec4(both, 0, 1);
}`;

const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0, 1); }`;

const LAND_PAINT = `
uniform vec2 uSize;
out vec4 colour;

// Mountains far away, only a skyline and light on it.
void range(inout vec3 c, vec2 p, float line, float seed, vec3 dark, vec3 lit, float fog) {
  line += .05 * (fbm(vec2(p.x * 14., seed), 6) - .5);
  float under = line - p.y;
  float edge = fwidth(p.y);
  float fold = fbm(vec2(p.x * 13. + under * 9., under * 7. + seed), 6) - fbm(vec2(p.x * 13. + under * 9. + .35, under * 7. + seed + .1), 6);
  vec3 body = mix(dark, lit, smoothstep(-.1, .13, fold));
  body = mix(body, vec3(.97, .77, .67), clamp(fog + under * 2.1, 0., .93));
  c = mix(c, body, smoothstep(-edge, edge, under));
}
float peak(float x, float at, float high, float left, float right) { float d = x - at; return high - max(-d * left, d * right); }

void main() {
  vec2 p = uView.zw + (gl_FragCoord.xy / uSize - .5) * uView.xy;
  vec3 eye = vec3(0, EYE, 0), ray = vec3(p / FOCAL, 1);
  vec3 c = sky(p);
  range(c, p, max(peak(p.x, .16, .035, .16, .2), peak(p.x, -.1, .02, .1, .12)), 4., vec3(.83, .66, .68), vec3(.92, .73, .7), .35);
  range(c, p, max(max(peak(p.x, .4, .188, .52, .28), peak(p.x, .52, .197, .5, .3)), peak(p.x, .2, .07, .5, .1)), 11., vec3(.58, .5, .56), vec3(.86, .67, .6), .12);
  gl_FragDepth = 1.;

  // Along one direction, the land is seen where it first rises above the line of sight.
  float z = FAR, rock, column = onMap(p.x / FOCAL, 1.).x, look = p.y / FOCAL;
  bool hit = smoothly(uSight, vec2(column, ${AWAY - 1})).x > look;
  if (hit) {
    float from = 0., to = ${AWAY - 1}.;
    for (int i = 0; i < 16; i++) {
      float half_ = (from + to) * .5;
      if (smoothly(uSight, vec2(column, half_)).x > look) to = half_; else from = half_;
    }
    z = ${NEAR} * exp((to + .5) / ${AWAY}. * ${GROWTH});
  }
  vec3 wall; bool roof;
  float house = hut(eye, ray, wall, roof);
  bool home = house > 0. && (!hit || house < z);
  float light = home || hit ? shade(eye + ray * (home ? house : z) + (home ? wall * .1 : vec3(0, .25, 0))) : 1.;
  if (home) {
    vec3 at = eye + ray * house, own = at - HUT;
    own.xz = TURN * own.xz;
    vec3 paint;
    float damp = fbm(own.xy * vec2(.9, .5) + own.z, 5);
    if (roof) {
      float rows = fract(own.z * 2.6);
      paint = vec3(.16, .115, .115) * (.65 + .6 * noise(vec2(own.x * 5., floor(own.z * 2.6) * 7.))) * (.7 + .3 * smoothstep(0., .25, rows));
      paint = mix(paint, vec3(.3, .16, .1), .5 * smoothstep(.5, .8, fbm(own.xz * 1.3, 4)));
    } else {
      vec2 face = abs(wall.x) > .6 ? own.zy : own.xy;
      vec2 brick = vec2(face.x * 1.3 + .5 * floor(face.y * 2.6), face.y * 2.6);
      vec2 joint = abs(fract(brick + .22 * noise(face * 5.)) - .5);
      paint = vec3(.5, .46, .42) * (.62 + .5 * hash(floor(brick) + 40.)) * (.75 + .5 * fbm(face * 4., 4));
      paint = mix(paint, vec3(.56, .52, .47), smoothstep(.36, .48, max(joint.x, joint.y)) * .35);
      paint = mix(paint, vec3(.62, .55, .47), .6 * smoothstep(.35, .6, damp)) * (.6 + .8 * damp);
      paint *= .65 + .35 * smoothstep(-.4, 1.2, own.y);
      vec2 door = abs(face - (abs(wall.x) > .6 ? vec2(9) : vec2(1.4, .7))) - vec2(.55, 1.1);
      vec2 pane = abs(face - (abs(wall.x) > .6 ? vec2(-.2, 1.6) : vec2(-1.8, 1.4))) - vec2(.42, .4);
      paint = mix(paint, vec3(.07, .05, .045), 1. - smoothstep(-.03, .04, min(max(door.x, door.y), max(pane.x, pane.y))));
      paint *= .55 + .45 * smoothstep(0., .7, 2.95 - own.y + (abs(wall.x) > .6 ? 3. : 0.));
    }
    float sun = max(dot(wall, SUN), 0.) * light;
    c = haze(expose(paint * (sun * vec3(3.1, 1.95, 1.1) + vec3(.4, .45, .56) * (.75 + .4 * wall.y))), house, p);
    gl_FragDepth = house / FAR;
  } else if (hit) {
    vec3 at = eye + ray * z;
    float e = max(.0011 * z, .03);
    vec3 near;
    for (int i = 0; i < 3; i++) {
      float bare;
      near[i] = land(at.xz + vec2(i == 1, i == 2) * e, 6, 1., bare);
      if (i == 0) rock = bare;
    }
    vec3 n = normalize(vec3(near.x - near.y, e, near.x - near.z));
    bool peakRock = z > 640. && rock > 0.;

    float patch_ = fbm(at.xz / 34., 5), fine = fbm(at.xz * vec2(1.1, .55), 4), grain = noise(at.xz * vec2(5., 2.5));
    vec3 grass = mix(vec3(.085, .165, .03), vec3(.27, .29, .045), smoothstep(.3, .65, patch_));
    // Higher up the left slope the grass has turned.
    float turned = smoothstep(6., 70., at.y + 40. * (patch_ - .5)) * step(at.x, 0.);
    grass = mix(grass, vec3(.42, .235, .075), turned * .85);
    grass *= .34 + .85 * fine + .4 * grain;
    float bloom = smoothstep(.52, .68, fbm(at.xz / vec2(22, 13) + 4., 4)) * smoothstep(-90., -10., at.x) * step(z, 260.);
    grass = mix(grass, vec3(.62, .17, .03), bloom * .65 * smoothstep(.45, .7, grain));
    grass = mix(grass, vec3(.6, .57, .5), step(.965, hash(floor(at.xz * 2.2))) * smoothstep(230., 60., z) * .55);
    float tone = fbm(vec2(at.x / 9., at.y / 26.) + at.z / 80., 6);
    vec3 stone = mix(vec3(.25, .235, .25), vec3(.5, .465, .455), smoothstep(.25, .75, tone));
    if (peakRock) {
      // Cracks, mostly upright, and ledges.
      vec2 face = vec2(at.x + .3 * at.z, at.y) + 9. * fbm(at.xy / 18., 3);
      float crack = 0.;
      for (float k = 1.; k < 9.; k *= 2.) crack += smoothstep(.8, 1., 1. - abs(2. * noise(face * k / vec2(13, 52) + k) - 1.)) / (1. + .5 * k);
      stone *= (.62 + .7 * fbm(face / vec2(3., 11.), 5)) * (1. - .62 * min(crack, 1.));
      n = normalize(n + .9 * vec3(fbm(face / vec2(7, 19), 5) - fbm(face / vec2(7, 19) + vec2(.25, 0), 5), fbm(face / 11. + 5., 4) - .47, 0) * vec3(3.4, 1.2, 0));
      stone = mix(stone, vec3(.15, .19, .07), smoothstep(.45, .8, n.y) * smoothstep(.42, .6, fbm(at.xy / 24., 4)) * .85);
    }
    vec3 paint = mix(grass, stone, rock);
    float facing = dot(n, SUN);
    float sun = (peakRock ? max(facing, 0.) : mix(max(facing, 0.), clamp(facing * .8 + .16, 0., 1.), .7 * (1. - rock))) * light;
    vec3 fill = vec3(.3, .37, .46) * (.35 + .4 * n.y) + vec3(.2, .13, .1) * max(-n.z, 0.) + (peakRock ? vec3(.2, .165, .2) : vec3(0));
    c = expose(paint * (sun * vec3(3.6, 2.2, 1.05) + fill));
    if (z < 14.) c *= .55;
    c = haze(c, z, p);
    gl_FragDepth = z / FAR;
  }
  // Light that comes over the hill on the right.
  c += vec3(.1, .055, .015) * exp(-dot(p - vec2(.6, .2), p - vec2(.6, .2)) * 13.) * (1. - c);
  colour = vec4(c + (hash(gl_FragCoord.xy) - .5) / 200., 1);
}`;

// Leaves of trees and bushes, many small ones, each lit by where it is on the crown.
const LEAF_PLACE = `
layout(location = 0) in vec4 aTree; // where it stands, how wide, how high
layout(location = 1) in vec4 aLeaf; // where on the crown, and its size
layout(location = 2) in vec4 aLook; // which way it faces, and the colour; below 0 for the trunk
out vec2 vAt;
flat out vec3 vColour;
flat out float vTrunk;
void main() {
  vec2 q = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2. - 1.;
  vec3 foot = vec3(aTree.x, ground(aTree.xy), aTree.y);
  vTrunk = aLook.w < 0. ? 1. : 0.;
  vAt = q;
  vec3 at;
  float z = foot.z;
  if (vTrunk > 0.) {
    at = foot + vec3(q.x * aTree.z * .055 * (1.3 - .3 * q.y), (q.y * .5 + .42) * aTree.w * .4, 0);
    vColour = expose(vec3(.07, .05, .04));
  } else {
    vec3 size = vec3(aTree.z, aTree.w * .46, aTree.z);
    vec3 middle = foot + vec3(0, aTree.w * (aTree.w < 3. ? .2 : .51), 0) + aLeaf.xyz * size;
    float spin = aLook.x * 9.;
    at = middle + vec3(mat2(cos(spin), sin(spin), -sin(spin), cos(spin)) * q * vec2(1., .62), 0) * aLeaf.w;
    z = middle.z;
    vec3 n = normalize(aLook.xyz);
    float deep = length(aLeaf.xyz);
    float luck = hash(floor(aLeaf.xy * 900.) + 500.);
    vec3 paint = aLook.w < 1. ? mix(vec3(.19, .17, .035), vec3(.4, .23, .04), aLook.w * .6 + luck * .4)
      : aLook.w < 2. ? mix(vec3(.36, .12, .025), vec3(.6, .23, .04), luck) : mix(vec3(.08, .13, .03), vec3(.2, .21, .05), luck);
    float light = aTree.w < 3. ? shade(foot + vec3(0, aTree.w, 0)) : 1.;
    float sun = smoothstep(-.25, .9, dot(n, SUN)) * smoothstep(.3, .95, deep) * light;
    vColour = expose(paint * (sun * vec3(3.7, 2.4, 1.2) + vec3(.34, .4, .5) * (.3 + .5 * max(n.y, 0.)) * smoothstep(.1, 1., deep)));
  }
  vec2 p = (at.xy - vec2(0, EYE)) * FOCAL / z;
  vColour = haze(vColour, z, p);
  gl_Position = vec4((p - uView.zw) * 2. / uView.xy, z / FAR * 2. - 1., 1);
}`;
const LEAF_PAINT = `#version 300 es
precision highp float;
in vec2 vAt;
flat in vec3 vColour;
flat in float vTrunk;
out vec4 colour;
void main() {
  if (vTrunk < .5 && dot(vAt, vAt) > 1.) discard;
  colour = vec4(vColour, 1);
}`;

const COPY = `#version 300 es
precision highp float;
uniform sampler2D uLand;
uniform vec2 uSize;
out vec4 colour;
void main() { colour = texture(uLand, gl_FragCoord.xy / uSize); }`;

// Everything that grows in front: a blade or a stem is a bent strip, a flower a small card at the end of one.
const GROW = `
layout(location = 0) in vec4 aPlace; // where it stands, how high, how wide
layout(location = 1) in vec4 aKind; // 0 blade, 1 poppy, 2 clover, 3 daisy; three random numbers
uniform float uTime;
out vec2 vAt;
out float vUp;
flat out vec4 vKind;
flat out float vSoft;
flat out float vFar;
void main() {
  float t = float(gl_VertexID >> 1) / 6., side = float(gl_VertexID & 1) * 2. - 1.;
  float x = aPlace.x, z = aPlace.y, high = aPlace.z, wide = aPlace.w;
  float gust = sin(x * .8 - uTime * 1.15 + z * .35) * .5 + sin(x * .31 - uTime * .53 - z * .2) * .5;
  float bend = (aKind.y - .5) * .75 - .1 - .17 * gust - .035 * sin(uTime * (2.2 + aKind.z) + aKind.w * 40.) * (1.2 - gust);
  bool head = aKind.x > .5;
  if (head) bend = bend * .55;
  float along = head ? 1. : t;
  vec2 at = vec2(x + bend * along * along * high, high * along * (1. - .3 * bend * bend * along));
  // Out of focus close to us.
  vSoft = smoothstep(3.5, 1.9, z);
  vAt = vec2(side, t * 2. - 1.);
  if (head) {
    float grow = 1. + vSoft * .5;
    vAt *= grow;
    float turn = bend * 1.1 + (aKind.y - .5) * .8;
    at += mat2(cos(turn), -sin(turn), sin(turn), cos(turn)) * (vAt * vec2(1., aKind.x > 2.5 ? .34 + .3 * aKind.z : 1.)) * wide;
  } else {
    float thin = wide * (1. - .85 * t * t) + .0007 * z;
    at.x += side * (thin + vSoft * .008);
  }
  vUp = head ? 1. : t;
  vKind = aKind;
  vFar = z;
  vec2 p = (at - vec2(0, EYE)) * FOCAL / z;
  gl_Position = vec4((p - uView.zw) * 2. / uView.xy, 0, 1);
}`;
const GROW_PAINT = `
in vec2 vAt;
in float vUp;
flat in vec4 vKind;
flat in float vSoft;
flat in float vFar;
out vec4 colour;
void main() {
  vec3 c;
  float a;
  vec2 q = vAt;
  float blur = max(vSoft * .5, fwidth(q.y) * .8);
  if (vKind.x < .5) {
    float edge = max(fwidth(q.x), vSoft * .9);
    a = 1. - smoothstep(1. - edge, 1., abs(q.x));
    vec3 low = vec3(.035, .075, .04), top = mix(vec3(.2, .33, .1), vec3(.47, .47, .17), vKind.z * vKind.z);
    c = mix(low, top, smoothstep(.15, 1.05, vUp)) * (.72 + .5 * vKind.w);
    c += vec3(.3, .2, .05) * smoothstep(.55, 1., vUp) * step(.72, vKind.w) * (.6 + .4 * q.x);
    c *= .86 + .14 * q.x;
  } else if (vKind.x < 1.5) {
    // A poppy from the side: petals that open upwards like a cup.
    vec2 f = q - vec2(0, -.72);
    float r = length(f), turn = atan(f.x, f.y);
    float rim = 1.28 + .2 * abs(cos(turn * 2.4 + vKind.z * 3.)) + .035 * sin(turn * 11. + vKind.w * 20.);
    a = (1. - smoothstep(rim - blur, rim + blur * .3, r)) * (1. - smoothstep(1.02 - blur * .7, 1.02 + blur * .7, abs(turn) - .25 * smoothstep(.0, .5, .5 - r)));
    float fold = smoothstep(.0, .55, abs(cos(turn * 2.4 + vKind.z * 3.)));
    c = mix(vec3(.72, .15, .02), vec3(1., .47, .08), smoothstep(.2, 1.3, r) * (.55 + .45 * fold));
    c = mix(c, vec3(1., .66, .2), .55 * smoothstep(.0, .9, turn) * smoothstep(.5, 1.2, r));
    c *= .86 + .14 * .4 * sin(turn * 31. + 3. * r) * smoothstep(.2, .8, r) * (1. - vSoft);
    if (vKind.y > .86) c = mix(c, vec3(1., .74, .1), .75);
  } else if (vKind.x < 2.5) {
    // Clover: a ball of small tubes.
    float r = length(q * vec2(1., 1.12)), turn = atan(q.x, q.y + .3);
    float rim = .86 + .08 * sin(turn * 15. + vKind.w * 9.) * (1. - vSoft);
    a = 1. - smoothstep(rim - blur, rim + blur * .4, r);
    float tube = .5 + .5 * sin(turn * 15. + r * 5. + vKind.w * 9.);
    c = mix(vec3(.27, .17, .47), vec3(.7, .54, .87), smoothstep(-.7, .8, q.y + .35 * q.x) * .75 + .25 * tube);
    c = mix(c, vec3(.62, .36, .66), .4 * vKind.z);
  } else {
    // A daisy, seen from low down.
    float r = length(q), turn = atan(q.y, q.x) + vKind.w * 6.;
    float petal = abs(cos(turn * 7.5));
    float rim = mix(.62, .98, sqrt(petal));
    a = 1. - smoothstep(rim - blur, rim + blur * .3, r);
    c = mix(vec3(.63, .62, .7), vec3(1., .95, .87), smoothstep(-.8, .7, q.y * .6 + q.x * .6 + .3 * petal));
    c *= .82 + .18 * smoothstep(.0, .5, petal);
    float eye = length((q - vec2(0, .06)) * vec2(1., .85));
    c = mix(c, mix(vec3(.72, .34, .03), vec3(1., .74, .14), smoothstep(-.3, .3, q.y + q.x)), 1. - smoothstep(.29 - blur * .5, .31 + blur * .5, eye));
  }
  // Darker towards us, warmer where the sun reaches.
  c *= mix(.62, 1., smoothstep(2., 5.5, vFar));
  c = mix(c, c * vec3(1.12, 1.02, .86) + .03, smoothstep(5., 11., vFar));
  colour = vec4(c * a, a);
}`;

function build(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()!;
  for (const [kind, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(kind)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}
function check(gl: WebGL2RenderingContext, program: WebGLProgram) {
  if (gl.getProgramParameter(program, gl.LINK_STATUS) || gl.isContextLost()) return;
  throw new Error(gl.getAttachedShaders(program)!.map((shader) => gl.getShaderInfoLog(shader)).join("\n") || gl.getProgramInfoLog(program)!);
}

// The same numbers every time, so that the picture is always the same.
function dice(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function growLeaves() {
  const random = dice(5);
  const out: number[] = [];
  function plant(x: number, z: number, wide: number, high: number, colour: number, leaves: number, size: number) {
    if (high > 3) out.push(x, z, wide, high, 0, 0, 0, 0, 0, 0, 0, -1);
    const clumps = Array.from({ length: high > 3 ? 46 : 7 }, () => {
      const up = random() * 1.75 - 0.75,
        turn = random() * 2 * PI,
        out = sqrt(max(0, 1 - up * up)) * (0.72 + 0.2 * random());
      return [cos(turn) * out * (up < 0 ? 1 : 0.94), up * 0.86, sin(turn) * out];
    });
    for (let i = 0; i < leaves; i++) {
      const clump = clumps[i % clumps.length].map((n) => n * (i % 5 ? 1 : 0.45)); // some fill the inside
      const up = random() * 2 - 1,
        turn = random() * 2 * PI,
        flat = sqrt(1 - up * up),
        r = 0.34 * random() ** 0.4;
      const own = [cos(turn) * flat, up, sin(turn) * flat];
      out.push(x, z, wide, high);
      out.push(...own.map((n, k) => clump[k] + n * r), size * (0.6 + 0.8 * random()));
      out.push(...own.map((n, k) => n * 0.6 + clump[k] * 0.8 + (random() - 0.5) * 0.4), colour);
    }
  }
  plant(29, 118, 7.6, 15.5, 0.6, 9000, 0.3);
  plant(-21.5, 128, 5.6, 11.5, 1.5, 6000, 0.27);
  plant(-16.4, 131, 3.6, 7.6, 1.5, 3000, 0.25);
  plant(35, 262, 5.4, 13, 1.2, 2500, 0.5);
  for (const [x, z, wide, high] of [[-14, 330, 6, 9], [-4, 350, 7, 11], [14, 340, 6, 8], [23, 330, 6, 8]]) plant(x, z, wide, high, 1.3, 1200, 0.7);
  for (let i = 0; i < 170; i++) {
    const left = random() < 0.62;
    const z = 85 + 430 * random() ** 1.4;
    const x = left ? -(26 + 0.16 * z) - random() * z * 0.5 : 34 + 0.1 * z + random() * z * 0.55;
    if (left && z < 105 && x > -52) continue; // the hut stands there
    const size = 0.7 + 1.5 * random() ** 2;
    plant(x, z, size * 1.5, size * 1.7, 2.5, 220, 0.16 + z * 0.0009);
  }
  return new Float32Array(out);
}

function growMeadow() {
  const random = dice(11);
  const plants: number[][] = [];
  const spot = (power: number) => {
    const z = 1.95 + 9.4 * random() ** power;
    return [(random() * 2 - 1) * (z * 0.95 + 0.3), z];
  };
  for (let i = 0; i < BLADES; i++) {
    const [x, z] = spot(0.72);
    plants.push([x, z, 0.3 + 0.36 * random() ** 1.5, 0.0035 + 0.004 * random(), 0, random(), random(), random()]);
  }
  const flowers = [
    { kind: 1, count: 420, high: 0.56, size: 0.05 },
    { kind: 2, count: 1700, high: 0.47, size: 0.03 },
    { kind: 3, count: 1300, high: 0.5, size: 0.046 },
  ];
  for (const { kind, count, high, size } of flowers) {
    for (let i = 0; i < count; ) {
      const [x, z] = spot(0.55);
      // They stand in groups, and most poppies on the right.
      const group = 0.5 + 0.5 * sin(x * 1.7 + kind * 2.1 + sin(z * 1.3 + kind)) * sin(z * 1.1 + kind * 1.3 + x * 0.4);
      if (random() > 0.15 + 0.85 * group ** 2 || (kind === 1 && random() > 0.35 + x / z)) continue;
      const look = [random(), random(), random()];
      const up = high + 0.2 * (random() - 0.4);
      plants.push([x, z, up, 0.0028, 0, look[0] * 0.55 + 0.225, look[1] * 0.4, look[2] * 0.6]);
      plants.push([x, z - 0.001, up, size * (0.75 + 0.5 * random()), kind, ...look]);
      i++;
    }
  }
  // A few right in front of us, out of focus.
  for (let i = 0; i < 26; i++) {
    const kind = 1 + ((i * 2 + 2) % 3);
    const z = 2 + 0.75 * random();
    plants.push([(((i * 0.618) % 1) * 2 - 1) * z * 0.9, z, 0.6 + 0.08 * random(), kind === 2 ? 0.04 : 0.062, kind, random(), random(), random()]);
  }
  return new Float32Array(plants.sort((a, b) => b[1] - a[1]).flat());
}

function makePainter(gl: WebGL2RenderingContext) {
  gl.getExtension("EXT_color_buffer_float");
  // The browser builds the programs beside the page. Any question to it before they are done, even for an extension, would
  // hold the page up for seconds.
  const beside = gl.getExtension("KHR_parallel_shader_compile");
  const programs = {
    map: build(gl, FULL, SHARED + LAND + MAP_PAINT),
    land: build(gl, FULL, SHARED + LAND + MAP + LAND_PAINT),
    leaf: build(gl, SHARED + MAP + LEAF_PLACE, LEAF_PAINT),
    copy: build(gl, FULL, COPY),
    grow: build(gl, SHARED + GROW, SHARED + GROW_PAINT),
  };
  let built = false;
  const none = gl.createVertexArray();
  function load(data: Float32Array, each: number) {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    for (let i = 0; i < each / 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, each * 4, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    return { array, count: data.length / each };
  }
  const leaves = load(growLeaves(), 12);
  const meadow = load(growMeadow(), 8);
  const frame = gl.createFramebuffer();
  const picture = gl.createTexture();
  const depth = gl.createRenderbuffer();
  const mapFrame = gl.createFramebuffer();
  const [map, sight] = [gl.createTexture(), gl.createTexture()];
  for (const [i, texture] of [map, sight].entries()) {
    gl.activeTexture(gl.TEXTURE1 + i);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texStorage2D(gl.TEXTURE_2D, 1, i ? gl.R32F : gl.RGBA32F, ACROSS, AWAY);
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  }
  gl.activeTexture(gl.TEXTURE0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, mapFrame);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, map, 0);
  let wide = 0,
    high = 0,
    strip = STRIPS;
  let view = [1, 1, 0, 0];

  function start(program: WebGLProgram, width: number, height: number) {
    gl.useProgram(program);
    gl.uniform4fv(gl.getUniformLocation(program, "uView"), view);
    gl.uniform2f(gl.getUniformLocation(program, "uSize"), width, height);
    gl.uniform1f(gl.getUniformLocation(program, "uReach"), view[0] / 2.2 + 0.4);
    gl.uniform1i(gl.getUniformLocation(program, "uMap"), 1);
    gl.uniform1i(gl.getUniformLocation(program, "uSight"), 2);
  }
  // For each direction, the highest line of sight that the land up to each distance blocks.
  function lookAlong() {
    const heights = new Float32Array(ACROSS * AWAY * 4);
    gl.readPixels(0, 0, ACROSS, AWAY, gl.RGBA, gl.FLOAT, heights);
    const blocked = new Float32Array(ACROSS * AWAY);
    for (let row = 0, i = 0; row < AWAY; row++) {
      const z = NEAR * Math.exp(((row + 0.5) / AWAY) * GROWTH);
      for (let column = 0; column < ACROSS; column++, i++) blocked[i] = max((heights[i * 4] - 1.25) / z, row ? blocked[i - ACROSS] : -9);
    }
    gl.activeTexture(gl.TEXTURE2);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, ACROSS, AWAY, gl.RED, gl.FLOAT, blocked);
    gl.activeTexture(gl.TEXTURE0);
  }

  return {
    busy: () => !built,
    size(width: number, height: number) {
      // The land is drawn larger than it is shown, which smooths its edges.
      // shortcut: at most 5 million pixels, so an integrated GPU keeps up; raise it if the land looks soft on a big screen.
      const more = min(2, sqrt(5000000 / (width * height)));
      wide = round(width * more);
      high = round(height * more);
      const shape = width / height;
      const tall = max(min(1, 1.34 / shape), 0.74);
      view = [tall * shape, tall, 0, 0.15];
      gl.bindTexture(gl.TEXTURE_2D, picture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, wide, high, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.LINEAR);
      for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE);
      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, wide, high);
      gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, picture, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      strip = 0;
    },
    // Works out the next strip of the land. True once all of it is there.
    land() {
      if (strip === STRIPS) return true;
      if (!built) {
        const all = Object.values(programs);
        if (beside && !all.every((program) => gl.getProgramParameter(program, beside.COMPLETION_STATUS_KHR))) return false;
        for (const program of all) check(gl, program);
        built = true;
      }
      gl.bindVertexArray(none);
      gl.disable(gl.BLEND);
      gl.depthFunc(gl.ALWAYS);
      const mapping = strip < MAP_STRIPS;
      const [w, h, at, of] = mapping ? [ACROSS, AWAY, strip, MAP_STRIPS] : [wide, high, strip - MAP_STRIPS, STRIPS - MAP_STRIPS];
      gl.bindFramebuffer(gl.FRAMEBUFFER, mapping ? mapFrame : frame);
      gl.viewport(0, 0, w, h);
      if (mapping) gl.disable(gl.DEPTH_TEST);
      else gl.enable(gl.DEPTH_TEST);
      gl.enable(gl.SCISSOR_TEST);
      const from = round((h * at) / of);
      gl.scissor(0, from, w, round((h * (at + 1)) / of) - from);
      start(mapping ? programs.map : programs.land, w, h);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.disable(gl.SCISSOR_TEST);
      if (strip === MAP_STRIPS - 1) lookAlong();
      if (++strip === STRIPS) {
        gl.depthFunc(gl.LESS);
        start(programs.leaf, wide, high);
        gl.bindVertexArray(leaves.array);
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, leaves.count);
      }
      return strip === STRIPS;
    },
    draw(time: number) {
      const { width, height } = gl.canvas;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.viewport(0, 0, width, height);
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, picture);
      start(programs.copy, width, height);
      gl.bindVertexArray(none);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      start(programs.grow, width, height);
      gl.uniform1f(gl.getUniformLocation(programs.grow, "uTime"), time);
      gl.bindVertexArray(meadow.array);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 14, meadow.count);
    },
  };
}

function mountMeadow(main: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity .7s";
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl?.getExtension("EXT_color_buffer_float")) return; // the plain colours stay
  main.appendChild(canvas);

  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let paint: ReturnType<typeof makePainter> | null = null; // made once the scene is on screen
  let time = 0,
    last = 0,
    raf = 0,
    wait = 0,
    visible = false;

  function loop(now: number) {
    raf = 0;
    if (!visible || gl!.isContextLost()) return;
    if (!paint) {
      paint = makePainter(gl!);
      return size(); // which starts the loop again
    }
    if (!canvas.width) return;
    const ready = paint.land();
    if (ready) {
      if (last && !calm.matches) time += min(0.1, (now - last) / 1000);
      last = now;
      paint.draw(time);
      canvas.style.opacity = "1";
    }
    if (!ready || !calm.matches) raf = requestAnimationFrame(loop);
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    raf = requestAnimationFrame(loop);
  }
  function size() {
    const W = main.clientWidth,
      H = main.clientHeight;
    if (!W || !H || !paint) return; // hidden, or not on screen yet
    const ratio = min(devicePixelRatio || 1, 2, sqrt(3700000 / (W * H)));
    canvas.width = round(W * ratio);
    canvas.height = round(H * ratio);
    paint.size(canvas.width, canvas.height);
    play();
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
    play,
    { signal },
  );
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(main);
  // The land takes a moment to work out, so it waits until the size has settled. Until then the old picture is stretched.
  const resized = new ResizeObserver(() => {
    clearTimeout(wait);
    wait = window.setTimeout(size, canvas.style.opacity === "1" ? 180 : 0);
  });
  resized.observe(main);

  return () => {
    cancelAnimationFrame(raf);
    clearTimeout(wait);
    events.abort();
    seen.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back. Not while it still builds, as that would hold the page
    // up until it is done; the browser then clears it away itself.
    if (!paint?.busy()) gl.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
