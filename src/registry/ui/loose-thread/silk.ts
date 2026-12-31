// Draws stitches as real thread: round, twisted, and brightest where it lies across the light.
import { HEIGHT, STRIDE } from "./stitches";

export type Light = {
  lamp: [x: number, y: number, z: number];
  night: number; // 0 to 1
  sun: [x: number, y: number, glow: number];
  nest: [x: number, y: number, glow: number];
};
export type Pose = { x: number; y: number; size: number; body: number; head: number; tail: number; lift: number; breath: number; eye: number };
// Stitches ready to draw. `count` is how many of them to draw, from the first.
export type Sewn = { array: WebGLVertexArrayObject; buffer: WebGLBuffer; count: number };

const COMMON = `#version 300 es
precision highp float;
uniform vec2 scene;    // its size, in units
uniform float px;      // pixels to a unit
uniform float time;
uniform vec3 lamp;
uniform float night;
uniform vec3 sunGlow, nestGlow; // place, strength
uniform sampler2D shadows;      // red: what the sun covers, green: what the bird, the branch and the thread cover

// The cloth is never quite flat: slow swells pass under it. This is the slope.
vec2 slope(vec2 p) {
  vec2 a = vec2(.0052, .0021), b = vec2(-.0023, .0061), c = vec2(.0105, -.0068);
  return 11. * a * cos(dot(p, a) - time * .32) + 9. * b * cos(dot(p, b) + time * .23 + 1.) + 3.2 * c * cos(dot(p, c) - time * .41 + 2.);
}
float shadow(vec2 p, float raised) {
  vec2 a = (p + vec2(-4., -6.)) / scene, b = (p + vec2(-13., -19.)) / scene;
  a.y = 1. - a.y; b.y = 1. - b.y;
  float near = max(textureLod(shadows, a, 1.).r * .5, textureLod(shadows, a, 1.).g * .55 * raised);
  return 1. - max(near, textureLod(shadows, b, 2.6).g * .5 * raised);
}
vec3 dayLight() { return mix(vec3(1.12, 1.05, .98), vec3(.44, .43, .74), night); }
// Warm light from the gold, wherever the gold is.
vec3 warmth(vec2 p) {
  float a = length(p - sunGlow.xy) / 210., b = length((p - nestGlow.xy) * vec2(1., 1.15)) / 190.;
  return vec3(1., .62, .26) * (sunGlow.z / (1. + a * a * a) + nestGlow.z / (1. + b * b * b));
}`;

const VERTEX = `${COMMON}
layout(location = 0) in vec4 ends;
layout(location = 1) in vec4 form;   // width, bend, distance along, dives
layout(location = 2) in vec4 colour; // and gloss
layout(location = 3) in vec4 shine;  // and part
layout(location = 4) in vec4 follow; // head at each end, tail at each end
uniform vec3 bird;  // place, size
uniform vec4 turns; // body, head, tail, lift
uniform float breath, eyeOpen;
out vec2 place, way;
out float t, side, across, along, reach;
flat out vec4 vColour, vShine, vForm;

vec2 turn(vec2 p, vec2 about, float by) {
  float c = cos(by), s = sin(by);
  p -= about;
  return about + vec2(p.x * c - p.y * s, p.x * s + p.y * c);
}
vec2 pose(vec2 p, vec2 f) {
  p = mix(p, turn(p, vec2(-58., -132.), turns.y), f.x);
  p = mix(p, turn(p, vec2(84., -80.), turns.z), f.y);
  // Breathing fills the breast.
  p += breath * vec2(-3., -1.) * exp(-dot(p - vec2(-80., -80.), p - vec2(-80., -80.)) / 3600.);
  p = turn(p, vec2(0., -6.), turns.x) + vec2(0., turns.w);
  return bird.xy + p * bird.z;
}
void main() {
  vec4 e = ends;
  float part = shine.w, wide = form.x, bend = form.y;
  if (part > 2.5 && part < 3.5) {
    // The lid comes down: everything in the eye closes to one curved line.
    e.yw = mix(vec2(-188.) - pow(abs(vec2(e.xz) + 101.), vec2(2.)) * .05, e.yw, eyeOpen);
  }
  if (part > 1.5 && part < 3.5) {
    e = vec4(pose(e.xy, follow.xz), pose(e.zw, follow.yw));
    // The feet stay on the branch.
    if (follow == vec4(0) && ends.w > 20.) e.zw = bird.xy + ends.zw * bird.z;
    wide *= bird.z; bend *= bird.z;
  }
  vec2 d = e.zw - e.xy;
  reach = max(length(d), .001);
  d /= reach;
  vec2 n = vec2(-d.y, d.x);
  t = float(gl_VertexID >> 1) / 5.;
  side = float(gl_VertexID & 1) * 2. - 1.;
  float slant = 4. * bend * (1. - 2. * t);
  way = normalize(d * reach + n * slant);
  across = max(wide * .5 * px, .55);
  side *= (across + .8) / across;
  vec2 p = mix(e.xy, e.zw, t) + n * bend * 4. * t * (1. - t);
  p += vec2(-way.y, way.x) * side * across / px;
  place = p;
  along = form.z + t * reach;
  vColour = colour; vShine = shine; vForm = vec4(wide, form.yzw);
  gl_Position = vec4(p.x / scene.x * 2. - 1., 1. - p.y / scene.y * 2., 0., 1.);
}`;

const THREAD = `${COMMON}
in vec2 place, way;
in float t, side, across, along, reach;
flat in vec4 vColour, vShine, vForm;
uniform bool mask;
uniform float raised; // whether the bird's shadow falls here
out vec4 result;
void main() {
  float wide = vForm.x, part = vShine.w, ends = min(t, 1. - t) * reach;
  // Where it goes into the cloth, the thread narrows.
  float tip = mix(1., smoothstep(-.3, 1., ends / wide), vForm.w);
  float narrow = mix(.5, 1., tip);
  float cover = clamp((narrow - abs(side)) * across + .5, 0., 1.);
  if (mask) { result = vec4(cover); return; }
  if (part > 4.5) { result = vec4(vColour.rgb * dayLight(), 1.) * cover * .42; return; }
  float s = clamp(side / narrow, -1., 1.);

  vec2 lie = slope(place), aside = vec2(-way.y, way.x);
  float rise = mix(0., .74 * (1. - 2. * t), vForm.w);
  vec3 along3 = normalize(vec3(way, rise - dot(lie, way) * 2.6));
  vec3 up = normalize(vec3(aside * s * .85 - lie * 1.6, sqrt(1. - .72 * s * s)));
  // Two plies, twisted. Seen only where the thread is thick enough.
  float ply = sin((along / (wide * 1.9) + s * .42) * 6.2832), seen = smoothstep(1.3, 3., across);
  along3 = normalize(along3 + vec3(aside * ply * .16 * seen, 0.));

  vec3 at = lamp - vec3(place, 0.);
  vec3 l = normalize(at), h = normalize(l + vec3(0, 0, 1));
  float key = max(dot(up, l), 0.), lean = dot(along3, h);
  float sheen = sqrt(max(0., 1. - lean * lean));
  float glint = .4 * pow(sheen, 9.) + .95 * pow(sheen, 60.);
  glint *= smoothstep(.0, .75, key) * (1. - .55 * s * s);

  // Darker between the threads, and where they go in.
  float hollow = (1. - .5 * s * s * s * s) * mix(.5, 1., tip) * (1. - .16 * seen * (ply * .5 + .5));
  float lit = shadow(place, raised);
  vec3 day = dayLight(), base = vColour.rgb, shine = vShine.rgb;
  float gloss = vColour.a;
  if (part > 3.5) { base = mix(base, vec3(.72, .76, .9) * 1.9, night); gloss += night * 1.4; }
  vec3 c = base * day * (.3 + .72 * key) * hollow * lit;
  c += shine * day * glint * gloss * .78 * hollow * mix(.35, 1., lit);
  // The gold's own light comes from the side, so it catches the threads that cross it.
  vec3 warm = warmth(place);
  c += warm * (base * .85 + shine * gloss * .24 * pow(sheen, 6.)) * hollow;
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  result = vec4(c, 1.) * cover;
}`;

const SHEET = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const CLOTH_SHADER = `${COMMON}
uniform float weave; // pixels to a thread
out vec4 result;
float chance(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  return mix(mix(chance(i), chance(i + vec2(1, 0)), f.x), mix(chance(i + vec2(0, 1)), chance(i + 1.), f.x), f.y);
}
void main() {
  vec2 pixel = vec2(gl_FragCoord.x, scene.y * px - gl_FragCoord.y), p = pixel / px;
  // Linen: over one, under one, with thicker places in the yarn.
  vec2 q = pixel / weave;
  vec2 cell = floor(q), f = fract(q) * 2. - 1.;
  bool over = mod(cell.x + cell.y, 2.) < 1.;
  vec2 g = over ? f : f.yx;
  float yarn = over ? cell.y : cell.x + 91.;
  float slub = noise(vec2(yarn * 1.7, (over ? q.x : q.y) * .06));
  float body = (1. - .19 * g.y * g.y) * (1. - .1 * g.x * g.x);
  float tone = .8 + .17 * chance(vec2(yarn, 3.)) + .16 * slub;

  vec2 lie = slope(p);
  vec3 up = normalize(vec3((over ? vec2(g.x * .12, g.y * .2) : vec2(g.y * .2, g.x * .12)) - lie * 3., 1.));
  vec3 l = normalize(lamp - vec3(p, 0.));
  float key = max(dot(up, l), 0.);
  // Night turns the red cloth to plum.
  vec3 base = mix(vec3(.6, .125, .18), vec3(.46, .15, .27), night) * tone * mix(.94, 1.06, noise(p * .004));
  vec3 c = base * body * dayLight() * (.3 + .9 * key) * shadow(p, 1.);
  c += base * body * warmth(p) * .8;
  // The corners fall away.
  vec2 v = p / scene - .5;
  c *= 1. - .42 * dot(v, v);
  c += (chance(gl_FragCoord.xy) - .5) / 255.;
  result = vec4(c, 1.);
}`;

export function createSilk(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return;

  function link(vertex: string, fragment: string) {
    const program = gl!.createProgram();
    for (const [type, code] of [[gl!.VERTEX_SHADER, vertex], [gl!.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl!.createShader(type)!;
      gl!.shaderSource(shader, code);
      gl!.compileShader(shader);
      gl!.attachShader(program, shader);
    }
    gl!.linkProgram(program);
    if (!gl!.getProgramParameter(program, gl!.LINK_STATUS)) return;
    const places = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!places.has(name)) places.set(name, gl!.getUniformLocation(program, name));
      return places.get(name)!;
    };
    return { program, at };
  }
  const thread = link(VERTEX, THREAD), cloth = link(SHEET, CLOTH_SHADER);
  if (!thread || !cloth) return;

  const plain = gl.createVertexArray();
  const shadows = gl.createTexture();
  const shade = gl.createFramebuffer();
  let shadeWidth = 1, shadeHeight = 1, width = HEIGHT;
  gl.bindTexture(gl.TEXTURE_2D, shadows);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  function draw(sewn: Sewn) {
    if (!sewn.count) return;
    gl!.bindVertexArray(sewn.array);
    gl!.drawArraysInstanced(gl!.TRIANGLE_STRIP, 0, 12, sewn.count);
  }

  return {
    gl,
    sew(list: number[] | Float32Array, moving = false): Sewn {
      const array = gl.createVertexArray(), buffer = gl.createBuffer();
      gl.bindVertexArray(array);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, list instanceof Float32Array ? list : new Float32Array(list), moving ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
      for (let i = 0; i < 5; i++) {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
        gl.vertexAttribDivisor(i, 1);
      }
      return { array, buffer, count: list.length / STRIDE };
    },
    resew(sewn: Sewn, list: Float32Array) {
      gl.bindBuffer(gl.ARRAY_BUFFER, sewn.buffer);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, list);
    },
    unpick(sewn: Sewn) {
      gl.deleteVertexArray(sewn.array);
      gl.deleteBuffer(sewn.buffer);
    },
    size(sceneWidth: number) {
      width = sceneWidth;
      // Shadows are soft, so a small picture of them is enough.
      shadeHeight = 320;
      shadeWidth = Math.round((shadeHeight * width) / HEIGHT);
      gl.bindTexture(gl.TEXTURE_2D, shadows);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, shadeWidth, shadeHeight, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shade);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, shadows, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    // `low` lies on the cloth: the sun among it is `gold`. `high` stands above it and throws a shadow.
    draw(low: Sewn[], gold: Sewn, high: Sewn[], time: number, light: Light, pose: Pose) {
      const px = canvas.height / HEIGHT;
      const shared = ({ program, at }: NonNullable<typeof thread>, px: number) => {
        gl.useProgram(program);
        gl.uniform2f(at("scene"), width, HEIGHT);
        gl.uniform1f(at("px"), px);
        gl.uniform1f(at("time"), time);
        gl.uniform3fv(at("lamp"), light.lamp);
        gl.uniform1f(at("night"), light.night);
        gl.uniform3fv(at("sunGlow"), light.sun);
        gl.uniform3fv(at("nestGlow"), light.nest);
      };
      gl.enable(gl.BLEND);
      gl.bindTexture(gl.TEXTURE_2D, null);
      shared(thread, shadeHeight / HEIGHT);
      gl.uniform3f(thread.at("bird"), pose.x, pose.y, pose.size);
      gl.uniform4f(thread.at("turns"), pose.body, pose.head, pose.tail, pose.lift);
      gl.uniform1f(thread.at("breath"), pose.breath);
      gl.uniform1f(thread.at("eyeOpen"), pose.eye);
      gl.uniform1i(thread.at("mask"), 1);
      gl.bindFramebuffer(gl.FRAMEBUFFER, shade);
      gl.viewport(0, 0, shadeWidth, shadeHeight);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.colorMask(true, false, false, false);
      draw(gold);
      gl.colorMask(false, true, false, false);
      high.forEach(draw);
      gl.colorMask(true, true, true, true);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.bindTexture(gl.TEXTURE_2D, shadows);
      gl.generateMipmap(gl.TEXTURE_2D);

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.disable(gl.BLEND);
      shared(cloth, px);
      // Whole pixels, or the weave would show stripes.
      gl.uniform1f(cloth.at("weave"), Math.max(3, Math.round(px * 2.7)));
      gl.bindVertexArray(plain);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      gl.enable(gl.BLEND);
      gl.useProgram(thread.program);
      gl.uniform1f(thread.at("px"), px);
      gl.uniform1i(thread.at("mask"), 0);
      gl.uniform1f(thread.at("raised"), 1);
      low.forEach(draw);
      draw(gold);
      gl.uniform1f(thread.at("raised"), 0);
      high.forEach(draw);
    },
  };
}
