"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A whole galaxy seen from outside, lying across the page like a great wheel and slowly turning. Your page goes inside it.
export function IslandUniverse({
  height = 9,
  tilt = -11,
  core = [0.5, 0.7],
  distance = 1,
  speed = 1,
  brightness = 1,
  className = "h-96",
  children,
}: {
  height?: number;
  tilt?: number;
  core?: [x: number, y: number];
  distance?: number;
  speed?: number;
  brightness?: number;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof mountGalaxy>>(undefined);
  const [x, y] = core;

  useEffect(() => {
    const view = mountGalaxy(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(
    () => viewRef.current?.set({ height, tilt, x, y, distance, speed, brightness }),
    [height, tilt, x, y, distance, speed, brightness],
  );

  return (
    <div className={`relative isolate w-full overflow-clip text-[#f6f1e9] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. The plain
            colour shows until the galaxy is ready, and stays where WebGL 2 is missing. */}
        <div ref={sceneRef} className="sticky top-0 h-full max-h-dvh overflow-hidden bg-[#040508]" />
      </div>
      {children}
    </div>
  );
}

const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
precision highp int;
precision highp sampler3D;
const float REACH = 13.; // how far the disc goes, in the galaxy's own units
const float PITCH = .3; // how tightly the arms are wound
`;

// Baked once: the disc from straight above. In red its young stars, in green its glowing gas, in blue its dust.
const DISC = `${HEAD}
uniform sampler3D uNoise;
uniform float uMap;
out vec4 colour;

const mat3 TURN = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);
float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 64., 0.).r;
}
vec3 noises(vec3 p) { return vec3(noise(p + 3.), noise(p + 13.), noise(p + 23.)) - .5; }
float cloud(vec3 p, int octaves) {
  float size = .5, sum = 0., all = 0.;
  for (int i = 0; i < octaves; i++) {
    sum += size * noise(p);
    all += size;
    p = TURN * p * 2.05 + 3.1;
    size *= .77;
  }
  return sum / all;
}
void main() {
  vec2 p = (gl_FragCoord.xy / uMap * 2. - 1.) * REACH;
  float r = length(p) + 1e-3, wind = log(r) / PITCH, along = atan(p.y, p.x) - wind;
  vec2 round = vec2(cos(along), sin(along)); // the angle only enters as a circle, so there is no seam
  float loose = cloud(vec3(round * 2.2, wind * 1.6) + 11., 4) - .5;
  float turn = along + loose * 1.7;
  float arm = pow(.5 + .5 * cos(2. * turn), 2.2), lane = pow(.5 + .5 * cos(2. * turn + .95), 5.);

  // Threads that run along the arms, and torn clumps that care less about them.
  vec3 q = TURN * vec3(round * (3.4 + 1.5 * r), wind * 1.5);
  float threads = cloud(q * 1.35 + noises(q * .9) * 1.2, 8);
  float lag = wind * .42;
  q = TURN * vec3(mat2(cos(lag), -sin(lag), sin(lag), cos(lag)) * p * 3.4, 4.);
  float clumps = cloud(q * 1.2 + noises(q * .8) * 1., 9);

  float edge = smoothstep(12.6, 7.5, r + loose * 3.);
  q = TURN * vec3(mat2(cos(lag), sin(-lag), sin(lag), cos(lag)) * p * 2.1, 9.);
  float haze = cloud(q + noises(q * 1.1) * 1.3, 9);
  float young = exp(-r / 6.5) * edge * smoothstep(1.4, 4.2, r) * (.12 + arm) * (.35 + exp(24. * (haze * .8 + threads * .2 - .51)));
  float gas = pow(smoothstep(.62, .84, cloud(vec3(p * 9., 7.), 3)), 1.5) * (.04 + arm) * smoothstep(2., 4., r) * edge * exp(-r / 9.);
  float dust = smoothstep(.45, 2., r) * edge * exp(-r / 8.) * (.5 + 1.3 * lane + .3 * arm) * exp(36. * (threads * .55 + clumps * .45 - .508));
  // Square roots keep the dark steps fine in eight bits.
  colour = vec4(sqrt(clamp(vec3(young / 6., gas, dust / 6.), 0., 1.)), 1.);
}`;

const EYE = `
uniform vec2 uSize, uCore; // in pixels, from the bottom left
uniform vec4 uView; // how high above the disc, how tilted, how far away, how far it has turned
const float LENS = 1.4;
vec3 eye() { return vec3(0., -cos(uView.x), sin(uView.x)) * uView.z; }
mat3 frame() {
  vec3 ahead = -normalize(eye()), right = vec3(1, 0, 0), up = cross(right, ahead);
  return mat3(cos(uView.y) * right + sin(uView.y) * up, cos(uView.y) * up - sin(uView.y) * right, ahead);
}
`;
const LOOK = `
vec3 look() { return normalize(frame() * vec3((gl_FragCoord.xy - uCore) / sqrt(uSize.x * uSize.y), LENS)); }
`;

// Worked out again only when the view changes: the round glow in the middle. In red what lies in front of the disc, in
// green what lies behind it. It looks the same however far the galaxy has turned.
const BULGE = `${HEAD}${EYE}${LOOK}
out vec4 colour;
void main() {
  vec3 from = eye(), way = look();
  float middle = -dot(from, way), disc = way.z < 0. ? -from.z / way.z : 1e4;
  colour = vec4(0, 0, 0, 1);
  for (int i = 0; i < 72; i++) {
    float t = (float(i) + .5) / 36. - 1., far = middle + sign(t) * t * t * 15., part = abs(t) * 30. / 36.;
    vec3 p = from + way * max(far, 0.);
    float r = length(p * vec3(1, 1, 1.5));
    float light = (exp(-2.1 * pow(r / .42, .62)) * 62. + exp(-r / 1.4) * .08) * part * step(0., far);
    // Fades from one side of the disc to the other, not in one jump.
    float front = smoothstep(-.25, .25, disc - far);
    colour.rg += light * vec2(front, 1. - front);
  }
}`;

const SKY = `${HEAD}
uniform vec2 uSize, uCore;
uniform float uRatio;
out vec4 colour;
uint mix32(uint v) {
  uint s = v * 747796405u + 2891336453u, w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
vec4 random(ivec2 cell, uint kind) {
  uint a = mix32(uint(cell.x + 4096) + mix32(uint(cell.y + 4096) + mix32(kind))), b = mix32(a), c = mix32(b), d = mix32(c);
  return vec4(a, b, c, d) / 4294967295.;
}
// At most one star in each square cell.
void sow(vec2 at, uint kind, float cell, float chance, float power, float brightest) {
  ivec2 home = ivec2(floor(at / cell));
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 k = home + ivec2(x, y);
    vec4 a = random(k, kind);
    if (a.z > chance) continue;
    float flux = min(pow(a.w + 1e-4, -.75), brightest) * power;
    float away = length(at - (vec2(k) + a.xy) * cell), wide = .5 / sqrt(uRatio) + .13 * log(1. + flux * 1.5);
    colour.rgb += mix(vec3(1., .74, .52), vec3(.72, .85, 1.1), smoothstep(.1, .8, random(k, kind + 50u).x)) * flux
      * (exp(-away * away / (2. * wide * wide)) + .03 * flux / (1. + flux) * exp(-away / (1.5 + wide * 2.)));
  }
}
void main() {
  vec2 at = (gl_FragCoord.xy - uCore) / uRatio;
  colour = vec4(0, 0, 0, 1);
  sow(at, 1u, 6., .035, .05, 14.);
  sow(at, 2u, 32., .12, .13, 14.);
  sow(at, 3u, 180., .32, 1.1, 3.4);
}`;

// Every frame: looks down through fourteen thin layers of the disc, each of them the baked map.
const SCENE = `${HEAD}${EYE}${LOOK}
uniform sampler2D uDisc, uBulge, uSky;
uniform float uOpen, uBright;
out vec4 colour;
void main() {
  vec3 from = eye(), way = look();
  vec2 here = gl_FragCoord.xy / uSize;
  float rough = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453);
  vec2 bulge = textureLod(uBulge, here, 0.).rg;
  vec3 light = vec3(0), through = vec3(1);
  float c = cos(uView.w), s = sin(uView.w), side = way.z < 0. ? 1. : -1.;
  // The light comes on in the middle and runs outwards.
  float lit = uOpen * 17.;
  // How much ground one pixel covers, and how much a sight line crosses for each unit of height. Each layer is blurred
  // over the stretch that it stands for: without that, the layers show as fine lines.
  mat2 spin = mat2(c, -s, s, c) / REACH * .5;
  vec2 ground = (from - way * from.z / way.z).xy, across = spin * dFdx(ground), down = spin * dFdy(ground);
  vec2 slant = spin * way.xy / max(abs(way.z), .02);
  for (int i = 0; i < 14; i++) {
    float t = 1. - (float(i) + .5) / 7., z = side * sign(t) * t * t * .4, part = t * t * .171 + .0015;
    float far = (z - from.z) / way.z;
    vec2 p = (from + way * far).xy;
    float r = length(p);
    if (far < 0. || r > REACH) continue;
    vec2 stretch = slant * part * 1.15;
    vec3 map = textureGrad(uDisc, spin * p + .5, across, down + stretch * (dot(down, stretch) < 0. ? -1. : 1.)).rgb;
    map *= map;
    part = min(part / abs(way.z), 1.);
    float old = exp(-r / 3.1) * smoothstep(REACH, 7., r);
    vec3 shine = old * mix(vec3(1., .78, .53), vec3(.62, .7, .9), smoothstep(1.5, 7., r)) * 1.1;
    vec3 fresh = map.r * vec3(2.6, 3.7, 6.) + map.g * vec3(4.2, 1.9, 2.4);
    light += through * (shine * exp(-abs(z) / .12) + fresh * 4.5 * exp(-abs(z) / .026)) * part * smoothstep(r - 4., r, lit);
    through *= exp(-min(map.b * 6. * exp(-abs(z) / .035) * part * 19., 6.) * vec3(.7, 1., 1.36));
  }
  const vec3 GOLD = vec3(1., .79, .57);
  light += (bulge.r + bulge.g * through) * GOLD * smoothstep(0., .35, uOpen);
  light = light * .55 * uBright + textureLod(uSky, here, 0.).rgb * mix(vec3(1), through, .7) * smoothstep(0., .5, uOpen);

  float m = dot(light, vec3(.3, .5, .2));
  vec3 hue = max(mix(vec3(1), light / (m + 1e-4), 1.2), 0.);
  float v = pow(m, 1.3) * 1.75;
  v /= 1. + v * 1.03;
  hue = mix(hue, vec3(1), .45 * smoothstep(.55, 1., v));
  vec3 seen = vec3(.0011, .0013, .0021) + v * hue * .96;
  colour = vec4(pow(min(seen, 1.), vec3(1. / 2.2)) + (rough - .5) * .014, 1.);
}`;

// The nearest and brightest stars of the disc, one point each, so that it glitters as it turns.
const STARS_AT = `${HEAD}${EYE}
uniform sampler2D uDisc;
uniform float uRatio, uOpen, uBright;
in vec4 aStar; // across, along, up, and how bright
in vec3 aHue;
out vec3 vHue;
void main() {
  float c = cos(uView.w), s = sin(uView.w), r = length(aStar.xy);
  vec3 p = vec3(mat2(c, s, -s, c) * aStar.xy, aStar.z), seen = (p - eye()) * frame();
  vec2 at = uCore + seen.xy / seen.z * LENS * sqrt(uSize.x * uSize.y);
  gl_Position = seen.z > .3 ? vec4(at / uSize * 2. - 1., 0., 1.) : vec4(2, 2, 2, 1);
  float dust = textureLod(uDisc, aStar.xy / REACH * .5 + .5, 1.).b;
  float near = clamp(uView.z / seen.z, .5, 2.2);
  gl_PointSize = max(1., (1. + aStar.w * 1.6) * uRatio * sqrt(near));
  vHue = aHue * aStar.w * near * exp(-dust * dust * (aStar.z < 0. ? 34. : 9.)) * smoothstep(r - 4., r, uOpen * 17.) * min(uBright, 1.4);
}`;
const STARS = `#version 300 es
precision highp float;
in vec3 vHue;
out vec4 colour;
void main() {
  vec2 p = gl_PointCoord * 2. - 1.;
  colour = vec4(vHue * exp(-dot(p, p) * 2.2), 0.);
}`;

const MAP = 2560, // pixels across the baked disc
  BANDS = 48, // it is baked in this many frames, so the page never stalls
  COUNT = 42000, // stars in the disc
  TURN = 780, // seconds for one turn
  OPENING = 4; // seconds

type View = { height: number; tilt: number; x: number; y: number; distance: number; speed: number; brightness: number };
type Step = { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };

function mountGalaxy(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGL2RenderingContext | null = null;
  let steps: Record<"disc" | "bulge" | "sky" | "scene" | "stars", Step>;
  let targets: { bulge: WebGLTexture; sky: WebGLTexture; disc: WebGLTexture; frame: WebGLFramebuffer };
  let view: View = { height: 9, tilt: -11, x: 0.5, y: 0.7, distance: 1, speed: 1, brightness: 1 };
  let band = 0, // how much of the disc is baked
    ratio = 1,
    open = 0, // how much light has come on, from 0 to 1
    turned = 0.6,
    last = 0,
    raf = 0,
    wait = 0,
    visible = false,
    skipped = 0,
    fresh = true, // a new size or setting has not been drawn yet
    moved = true; // the still parts have to be worked out again

  function load({ program, at }: Step) {
    gl!.useProgram(program);
    const { width, height } = canvas;
    gl!.uniform2f(at("uSize"), width, height);
    gl!.uniform2f(at("uCore"), view.x * width, (1 - view.y) * height);
    gl!.uniform1f(at("uRatio"), ratio);
    gl!.uniform4f(at("uView"), (view.height * Math.PI) / 180, (view.tilt * Math.PI) / 180, 26 * view.distance, turned);
    gl!.uniform1f(at("uOpen"), 1 - (1 - open) ** 2);
    gl!.uniform1f(at("uBright"), view.brightness);
    return at;
  }
  function aim(texture: WebGLTexture | null) {
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, texture && targets.frame);
    if (texture) gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, texture, 0);
  }
  function bake() {
    aim(targets.disc);
    gl!.viewport(0, 0, MAP, MAP);
    gl!.enable(gl!.SCISSOR_TEST);
    const foot = Math.floor((MAP * band) / BANDS);
    gl!.scissor(0, foot, MAP, Math.floor((MAP * (band + 1)) / BANDS) - foot);
    const at = load(steps.disc);
    gl!.uniform1f(at("uMap"), MAP);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.disable(gl!.SCISSOR_TEST);
    if (++band < BANDS) return;
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.generateMipmap(gl!.TEXTURE_2D);
    canvas.style.opacity = "1";
  }
  function draw() {
    const { width, height } = canvas;
    gl!.viewport(0, 0, width, height);
    if (moved) {
      for (const [unit, name] of [
        [2, "bulge"],
        [3, "sky"],
      ] as const) {
        aim(null);
        gl!.activeTexture(gl!.TEXTURE0 + unit);
        gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGBA16F, width, height, 0, gl!.RGBA, gl!.HALF_FLOAT, null);
        aim(targets[name]);
        // Not read while it is written.
        load(steps[name]);
        gl!.drawArrays(gl!.TRIANGLES, 0, 3);
      }
      moved = false;
    }
    aim(null);
    load(steps.scene);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    load(steps.stars);
    gl!.enable(gl!.BLEND);
    gl!.blendFunc(gl!.ONE, gl!.ONE);
    gl!.drawArrays(gl!.POINTS, 0, COUNT);
    gl!.disable(gl!.BLEND);
  }
  function loop(now: number) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    raf = 0;
    if (!gl || !visible) return;
    if (band < BANDS) bake();
    else {
      const opening = open < 1;
      open = calm.matches ? 1 : Math.min(1, open + step / OPENING);
      if (!calm.matches) turned += (step * view.speed * Math.PI * 2) / TURN;
      // It turns so slowly that a third of the frames are enough once it is lit.
      if (fresh || opening || view.speed > 2 || ++skipped > 2) {
        draw();
        skipped = 0;
      }
      fresh = false;
    }
    if (band < BANDS || open < 1 || (!calm.matches && view.speed)) raf = requestAnimationFrame(loop);
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    fresh = true;
    raf = visible && gl ? requestAnimationFrame(loop) : 0;
  }
  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!W || !H) return;
    // shortcut: caps the pixels so an integrated GPU keeps up with a moving picture; raise it for faster ones.
    ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(1.9e6 / (W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    moved = true;
    // Drawn at once: a new size clears the picture.
    if (gl && band === BANDS) draw();
  }
  function start() {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context?.getExtension("EXT_color_buffer_float")) return;
    const build = (vertex: string, fragment: string): Step => {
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
      context.bindAttribLocation(program, 0, "aStar");
      context.bindAttribLocation(program, 1, "aHue");
      context.linkProgram(program);
      const places = new Map<string, WebGLUniformLocation | null>();
      const at = (name: string) => {
        if (!places.has(name)) places.set(name, context.getUniformLocation(program, name));
        return places.get(name)!;
      };
      return { program, at };
    };
    steps = {
      disc: build(FULL, DISC),
      bulge: build(FULL, BULGE),
      sky: build(FULL, SKY),
      scene: build(FULL, SCENE),
      stars: build(STARS_AT, STARS),
    };
    // Compiled in the background where the browser can, so the page does not stall.
    const background = context.getExtension("KHR_parallel_shader_compile");
    const ready = () =>
      !background || Object.values(steps).every(({ program }) => context.getProgramParameter(program, background.COMPLETION_STATUS_KHR));
    const check = () => {
      if (ready() || context.isContextLost()) prepare(context);
      else wait = window.setTimeout(check, 30);
    };
    check();
  }
  function prepare(context: WebGL2RenderingContext) {
    for (const { program, at } of Object.values(steps)) {
      if (!context.getProgramParameter(program, context.LINK_STATUS)) {
        if (!context.isContextLost()) throw new Error(context.getProgramInfoLog(program) ?? "IslandUniverse: shader failed");
        return;
      }
      context.useProgram(program);
      ["uNoise", "uDisc", "uBulge", "uSky"].forEach((name, unit) => context.uniform1i(at(name), unit));
    }
    // Always the same numbers, so it is always the same galaxy.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) random();
    context.activeTexture(context.TEXTURE0);
    context.bindTexture(context.TEXTURE_3D, context.createTexture());
    context.texImage3D(context.TEXTURE_3D, 0, context.R16F, 64, 64, 64, 0, context.RED, context.FLOAT, new Float32Array(64 ** 3).map(random));
    context.texParameteri(context.TEXTURE_3D, context.TEXTURE_MIN_FILTER, context.LINEAR);
    const texture = (unit: number, filter: number) => {
      const made = context.createTexture();
      context.activeTexture(context.TEXTURE0 + unit);
      context.bindTexture(context.TEXTURE_2D, made);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, filter);
      for (const side of [context.TEXTURE_WRAP_S, context.TEXTURE_WRAP_T]) context.texParameteri(context.TEXTURE_2D, side, context.CLAMP_TO_EDGE);
      return made;
    };
    const disc = texture(1, context.LINEAR_MIPMAP_LINEAR);
    context.texStorage2D(context.TEXTURE_2D, Math.floor(Math.log2(MAP)) + 1, context.RGBA8, MAP, MAP);
    // Seen at a low angle, the disc is blurred without this.
    const sharp = context.getExtension("EXT_texture_filter_anisotropic");
    if (sharp) context.texParameterf(context.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    targets = { disc, bulge: texture(2, context.LINEAR), sky: texture(3, context.LINEAR), frame: context.createFramebuffer() };

    // Stars are likelier near the middle and in the arms: blue in the arms, golden between them.
    const stars = new Float32Array(COUNT * 7);
    for (let i = 0; i < COUNT; ) {
      const r = 2.4 - Math.log(random() * random()) * 2.3,
        angle = random() * Math.PI * 2;
      const arm = (0.5 + 0.5 * Math.cos(2 * (angle - Math.log(r) / 0.3))) ** 2;
      if (r > 11.5 || random() > 0.1 + arm) continue;
      const bright = Math.min(1, 0.055 * random() ** -0.6);
      const up = (random() + random() + random() - 1.5) * 0.22;
      const hue = random() < arm * Math.min(1, r / 5) ? (random() < 0.07 ? [1, 0.5, 0.58] : [0.6, 0.78, 1]) : [1, 0.8, 0.58];
      stars.set([r * Math.cos(angle), r * Math.sin(angle), up, bright, ...hue], i++ * 7);
    }
    context.bindBuffer(context.ARRAY_BUFFER, context.createBuffer());
    context.bufferData(context.ARRAY_BUFFER, stars, context.STATIC_DRAW);
    for (const [place, length, offset] of [
      [0, 4, 0],
      [1, 3, 16],
    ]) {
      context.enableVertexAttribArray(place);
      context.vertexAttribPointer(place, length, context.FLOAT, false, 28, offset);
    }
    gl = context;
    band = 0;
    moved = true;
    if (!canvas.isConnected) scene.append(canvas);
    size();
    play();
  }

  const events = new AbortController();
  const { signal } = events;
  calm.addEventListener("change", play, { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      gl = null;
      play();
    },
    { signal },
  );
  canvas.addEventListener("webglcontextrestored", start, { signal });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  const resized = new ResizeObserver(size);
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
      clearTimeout(wait);
      events.abort();
      seen.disconnect();
      resized.disconnect();
      // Browsers allow only a few contexts at once: hand this one back.
      canvas.getContext("webgl2")?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
