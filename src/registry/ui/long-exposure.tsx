"use client";

import { useEffect, useRef, type ReactNode } from "react";

const NIGHT = "#05070d",
  GLASS = "#f0eee8";

// The Milky Way, gathered like a photograph with the shutter left open. On a dark page it is the night sky. On a light one
// it is the glass negative that observatories kept of it, with the stars in ink. Your page goes inside it.
export function LongExposure({
  look,
  tilt = 20,
  core = [0.68, 0.68],
  exposure = 1,
  className = "h-96",
  children,
}: {
  look?: "sky" | "plate";
  tilt?: number;
  core?: [x: number, y: number];
  exposure?: number;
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
  useEffect(() => viewRef.current?.place(x, y, tilt), [x, y, tilt]);
  useEffect(() => viewRef.current?.expose(look, exposure), [look, exposure]);

  // light-dark() follows the page's color-scheme.
  const both = (plate: string, sky: string) => (look ? (look === "sky" ? sky : plate) : `light-dark(${plate}, ${sky})`);
  return (
    <div style={{ color: both("#12141d", "#f4f2ed") }} className={`relative isolate w-full overflow-clip ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. The plain
            colour shows until the first light comes in, and stays where WebGL 2 is missing. */}
        <div ref={sceneRef} style={{ background: both(GLASS, NIGHT) }} className="sticky top-0 h-full max-h-dvh overflow-hidden" />
      </div>
      {children}
    </div>
  );
}

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

// Step one: the glow. Looks out from where the Sun is, 8.2 thousand parsecs from the centre, through a model of the galaxy:
// a disc, spiral arms and a bulge, with dust in the way. All lengths are in thousands of parsecs.
const GLOW = `#version 300 es
precision highp float;
precision highp sampler3D;
uniform sampler3D uNoise;
uniform vec2 uSize, uCore; // in pixels, from the bottom left
uniform float uTilt;
out vec4 colour;

const float SUN = 8.2;
const mat3 TURN = mat3(0., .8, .6, -.8, .36, -.48, -.6, -.48, .64);

float noise(vec3 p) {
  vec3 i = floor(p), f = fract(p);
  return textureLod(uNoise, (i + f * f * (3. - 2. * f) + .5) / 64., 0.).r;
}

// How much one sheet of dust, this far away, holds back. Sheets, and not a fog: that keeps the edges of the clouds torn.
float dust(vec3 way, float far, float seed) {
  vec3 p = way * far;
  float lift = .03 + (.09 + .02 * far) * (noise(vec3(p.xy * 1.8 / pow(far, .35), seed + 3.)) - .5);
  float level = exp(-abs(p.z - lift) / (.055 + .018 * far));
  if (level < .003) return 0.;
  vec3 q = TURN * p * 6.4 / pow(far, .78) + seed * 7.3;
  q += (vec3(noise(q * .9 + 3.), noise(q * .9 + 17.), noise(q * .9 + 31.)) - .5) * .8;
  q += (vec3(noise(q * 2.7 + 13.), noise(q * 2.7 + 7.), noise(q * 2.7 + 41.)) - .5) * .36;
  float size = .5, all = 0., clouds = 0., threads = 0.;
  for (int i = 0; i < 9; i++) {
    float n = noise(q), thread = 1. - abs(2. * n - 1.);
    clouds += size * n;
    threads += size * thread * thread;
    all += size;
    q = TURN * q * 2.07 + 5.7;
    size *= .64;
  }
  float thick = (clouds * .82 + threads * .18) / all + .012 + (noise(p * 1.6 / pow(far, .6) + seed * 3.1) - .5) * .22;
  return pow(level, .8) * exp(15. * (thick - .505)) * .5;
}

vec3 starlight(vec3 p) {
  float r = length(p.xy), z = abs(p.z);
  float arm = pow(.5 + .5 * cos(2. * (atan(p.y, p.x) - log(max(r, .3)) * 4.1) + .6), 3.);
  float old = 1.25 * exp((SUN - r) / 3.1 - z / .3);
  float young = exp((SUN - r) / 3.4 - z / .075) * (.25 + 2.2 * arm) * smoothstep(1.5, 4., r) * (.35 + 1.3 * noise(p * vec3(2.6, 2.6, 7.)));
  vec3 bar = vec3(mat2(.9, .43, -.43, .9) * p.xy, p.z) / vec3(1.5, .75, .62);
  float bulge = 196. * exp(-2.1 * length(bar));
  // Gas lit up by new stars: a few small rosy knots.
  float knot = z < .16 ? smoothstep(.86, .97, noise(p * 9. + 50.)) * exp(-z / .05) * smoothstep(2., 5., r) : 0.;
  return old * vec3(.8, .89, 1.06) + young * vec3(.81, 1.04, 1.5) + bulge * vec3(1., .84, .62) + knot * vec3(30., 9., 15.);
}

void main() {
  vec2 at = (gl_FragCoord.xy - uCore) / sqrt(uSize.x * uSize.y) * 1.25;
  float c = cos(uTilt), s = sin(uTilt);
  at = mat2(c, -s, s, c) * at;
  vec3 way = vec3(cos(at.y) * cos(at.x), -cos(at.y) * sin(at.x), sin(at.y));
  vec3 through = vec3(1), light = vec3(0);
  float from = .06;
  for (int i = 0; i < 48; i++) {
    float to = from * 1.12868, far = (from + to) * .5; // 48 of these steps reach 20
    // Dust lets red through more easily than blue, which is why the heart of the galaxy looks golden.
    if (i % 5 == 2 && far > .12 && far < 9.) through *= exp(-min(dust(way, far, float(i)), 5.) * vec3(.8, 1., 1.24));
    vec3 p = way * far - vec3(SUN, 0., -.02);
    p.z -= .11 * (noise(vec3(p.xy * .42, 2.5)) - .5) * smoothstep(1., 5., far);
    if (abs(p.z) < 2.6) light += through * starlight(p) * (to - from);
    from = to;
  }
  colour = vec4(light * .05, 1.);
}`;

// Step two: the stars. Many faint ones and few bright ones, and most of them where the galaxy shines through.
const STARS = `#version 300 es
precision highp float;
precision highp int;
uniform sampler2D uGlow;
uniform vec2 uSize, uCore;
uniform float uRatio;
out vec4 colour; // the light, and in alpha a number of its own for each star that twinkles

uint mix32(uint v) {
  uint s = v * 747796405u + 2891336453u, w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u;
  return (w >> 22u) ^ w;
}
vec4 random(ivec2 cell, uint kind) {
  uint a = mix32(uint(cell.x + 4096) + mix32(uint(cell.y + 4096) + mix32(kind))), b = mix32(a), c = mix32(b), d = mix32(c);
  return vec4(a, b, c, d) / 4294967295.;
}
// At most one star in each square cell. "Anywhere" and "band" are the chances of one in the open sky and in bright parts.
void sow(vec2 at, uint kind, float cell, float anywhere, float band, float power, float brightest, bool twinkles) {
  ivec2 home = ivec2(floor(at / cell));
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    ivec2 k = home + ivec2(x, y);
    vec4 a = random(k, kind), b = random(k, kind + 50u);
    vec2 spot = (vec2(k) + a.xy) * cell;
    vec3 glow = textureLod(uGlow, (spot * uRatio + uCore) / uSize, 0.).rgb;
    float bright = dot(glow, vec3(.3, .5, .2));
    bright *= bright;
    if (a.z > anywhere + band * bright / (bright + .12)) continue;
    float flux = min(pow(a.w + 1e-4, -.75), brightest) * power;
    float away = length(at - spot), wide = .5 / sqrt(uRatio) + .13 * log(1. + flux * 1.5);
    float shape = exp(-away * away / (2. * wide * wide)) + .03 * flux / (1. + flux) * exp(-away / (1.5 + wide * 2.));
    vec3 own = mix(vec3(1., .74, .5), vec3(.7, .84, 1.12), smoothstep(.1, .8, b.x));
    vec3 around = glow / (max(glow.r, max(glow.g, glow.b)) + 1e-4);
    colour.rgb += own * mix(vec3(1), around, .6) * flux * shape * .8;
    if (twinkles && shape > .04) colour.a = .02 + b.y;
  }
}
void main() {
  vec2 at = (gl_FragCoord.xy - uCore) / uRatio;
  colour = vec4(0);
  sow(at, 1u, 1.6, .012, .95, .06, 7., false);
  sow(at, 2u, 3.6, .03, .55, .07, 12., false);
  sow(at, 3u, 9., .07, .4, .09, 20., false);
  sow(at, 4u, 36., .13, .35, .3, 11., true);
  sow(at, 5u, 170., .4, .2, 1.9, 3.2, true);
}`;

// Step three, the only one that runs again: how the light falls on the eye, or on the glass.
const PRINT = `#version 300 es
precision highp float;
uniform sampler2D uGlow, uStars;
uniform vec2 uSize, uCore;
uniform float uOpen, uPlate, uInward, uExposure, uTime;
out vec4 colour;

float grain(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * .1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
void main() {
  vec4 stars = texelFetch(uStars, ivec2(gl_FragCoord.xy), 0);
  if (stars.a > 0.) stars.rgb *= 1. + .3 * (1. - uPlate) * sin(uTime * (.7 + stars.a * 2.3) + stars.a * 90.);
  // The brightest stars are there almost at once. The galaxy takes its time.
  vec3 light = textureLod(uGlow, gl_FragCoord.xy / uSize, 0.).rgb * .94 * pow(uOpen, 1.7) + stars.rgb * smoothstep(0., .5, uOpen);
  light *= uExposure;
  float rough = grain(gl_FragCoord.xy) - .5;

  float m = dot(light, vec3(.3, .5, .2));
  vec3 hue = max(mix(vec3(1), light / (m + 1e-4), 1.22), 0.);
  float v = pow(max(m - .02, 0.), 1.45) * 1.45;
  v /= 1. + v * .95;
  v *= 1. - .1 * smoothstep(.5, 1., v);
  vec3 sky = pow(min(vec3(.0015, .0023, .0045) + v * hue * .93, 1.), vec3(1. / 2.2)) + rough * .012;

  float black = pow(dot(light, vec3(.25, .5, .35)), 1.12) * 1.2;
  black /= 1. + black * .93;
  const vec3 GLASS = vec3(.945, .936, .912), INK = vec3(.075, .085, .12);
  vec3 plate = GLASS * pow(INK / GLASS, vec3(.98, 1., .96) * black) + rough * .018;

  // One turns into the other from the edges in to the heart of the galaxy, so what lies under the words changes first.
  vec2 reach = max(uCore, uSize - uCore);
  float away = length(gl_FragCoord.xy - uCore) / length(reach) - .16 * min(black * 1.4, 1.);
  away = mix(away, 1. - away, uInward);
  colour = vec4(mix(sky, plate, smoothstep(away, away + .22, uPlate * 1.56 - .17)), 1.);
}`;

const STRIP = 70000; // pixels of a slow step in one frame, so the page never stalls
const OPENING = 4.5,
  TURNING = 1.4; // seconds

type Target = { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number };

function mountGalaxy(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const night = matchMedia("(prefers-color-scheme: dark)");
  let gl: WebGL2RenderingContext | null = null;
  let steps: Record<"glow" | "stars" | "print", { program: WebGLProgram; at: (name: string) => WebGLUniformLocation | null }>;
  let picture: { glow: Target; stars: Target } | undefined; // the finished one
  let next: { glow: Target; stars: Target; strip: number; strips: number; ratio: number } | undefined; // the one in the making
  let spot = [0.68, 0.68, 20],
    look: "sky" | "plate" | undefined,
    exposure = 1;
  let open = 0, // how much light has come in, from 0 to 1
    plate = -1, // 0 is the sky, 1 the plate, and below 0 not known yet
    goal = 0,
    inward = false, // which way the change runs
    time = 0,
    last = 0,
    raf = 0,
    wait = 0,
    visible = false,
    odd = false,
    fresh = false; // a new size or setting has not been drawn yet

  function target(width: number, height: number): Target {
    const texture = gl!.createTexture(),
      frame = gl!.createFramebuffer();
    gl!.bindTexture(gl!.TEXTURE_2D, texture);
    gl!.texStorage2D(gl!.TEXTURE_2D, 1, gl!.RGBA16F, width, height);
    for (const side of [gl!.TEXTURE_WRAP_S, gl!.TEXTURE_WRAP_T]) gl!.texParameteri(gl!.TEXTURE_2D, side, gl!.CLAMP_TO_EDGE);
    gl!.texParameteri(gl!.TEXTURE_2D, gl!.TEXTURE_MIN_FILTER, gl!.LINEAR);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, frame);
    gl!.framebufferTexture2D(gl!.FRAMEBUFFER, gl!.COLOR_ATTACHMENT0, gl!.TEXTURE_2D, texture, 0);
    return { texture, frame, width, height };
  }
  function free(old?: { glow: Target; stars: Target }) {
    for (const { texture, frame } of old ? [old.glow, old.stars] : []) {
      gl!.deleteTexture(texture);
      gl!.deleteFramebuffer(frame);
    }
  }
  // Starts a new picture. The old one stays up until it is done.
  function begin() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!gl || !W || !H) return;
    free(next);
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if a sharp 4K picture matters more than memory.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (W * H)));
    const soft = Math.min(ratio, Math.sqrt(2.4e6 / (W * H))); // the glow is softer, and slow to work out
    const size = (by: number) => [Math.max(1, Math.round(W * by)), Math.max(1, Math.round(H * by))] as const;
    const strips = Math.max(8, Math.ceil((W * H * soft * soft) / STRIP));
    next = { glow: target(...size(soft)), stars: target(...size(ratio)), strip: 0, strips, ratio };
    play();
  }
  function work() {
    if (!gl || !next) return;
    const { strips } = next,
      first = next.strip < strips;
    const { program, at } = first ? steps.glow : steps.stars;
    const { frame, width, height } = first ? next.glow : next.stars;
    const part = next.strip % strips,
      foot = Math.floor((height * part) / strips);
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.viewport(0, 0, width, height);
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, foot, width, Math.floor((height * (part + 1)) / strips) - foot);
    gl.useProgram(program);
    gl.bindTexture(gl.TEXTURE_2D, first ? null : next.glow.texture);
    gl.uniform2f(at("uSize"), width, height);
    gl.uniform2f(at("uCore"), spot[0] * width, (1 - spot[1]) * height);
    gl.uniform1f(at("uTilt"), (spot[2] * Math.PI) / 180);
    gl.uniform1f(at("uRatio"), next.ratio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.SCISSOR_TEST);
    if (++next.strip < strips * 2) return;
    free(picture);
    picture = next;
    next = undefined;
    canvas.width = picture.stars.width;
    canvas.height = picture.stars.height;
    canvas.style.opacity = "1";
    fresh = true;
  }
  function print() {
    if (!gl || !picture) return;
    const { program, at } = steps.print;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, picture.stars.texture);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, picture.glow.texture);
    gl.uniform2f(at("uSize"), canvas.width, canvas.height);
    gl.uniform2f(at("uCore"), spot[0] * canvas.width, (1 - spot[1]) * canvas.height);
    gl.uniform1f(at("uOpen"), 1 - (1 - open) ** 2);
    gl.uniform1f(at("uPlate"), plate * plate * (3 - 2 * plate));
    gl.uniform1f(at("uInward"), inward ? 1 : 0);
    gl.uniform1f(at("uExposure"), exposure);
    gl.uniform1f(at("uTime"), time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now: number) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    time += step;
    if (next) work();
    const moving = open < 1 || plate !== goal;
    if (picture && moving) {
      open = calm.matches ? 1 : Math.min(1, open + step / OPENING);
      plate = calm.matches ? goal : plate < goal ? Math.min(goal, plate + step / TURNING) : Math.max(goal, plate - step / TURNING);
    }
    // Twinkling is slow, so half the frames are enough for it. A plate does not twinkle: once it is developed there is
    // nothing left to draw.
    const twinkling = !calm.matches && plate < 1;
    odd = !odd;
    if (moving || fresh || (twinkling && odd)) print();
    fresh = false;
    const more = next || open < 1 || plate !== goal || twinkling;
    raf = visible && more ? requestAnimationFrame(loop) : 0;
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    fresh = true;
    raf = visible && gl ? requestAnimationFrame(loop) : 0;
  }
  // Sky or plate: what was asked for, or what suits the page.
  function turn() {
    const scheme = getComputedStyle(scene.parentElement!.parentElement!).colorScheme;
    const dark = scheme.includes("dark") && (!scheme.includes("light") || night.matches);
    goal = (look ? look === "plate" : !dark) ? 1 : 0;
    if (plate < 0) plate = goal;
    // Turned back halfway, it goes back the way it came.
    if (plate === 0 || plate === 1) inward = plate < goal;
    play();
  }
  function start() {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context?.getExtension("EXT_color_buffer_float")) return;
    const build = (code: string) => {
      const program = context.createProgram();
      for (const [type, source] of [
        [context.VERTEX_SHADER, VERT],
        [context.FRAGMENT_SHADER, code],
      ] as const) {
        const shader = context.createShader(type)!;
        context.shaderSource(shader, source);
        context.compileShader(shader);
        context.attachShader(program, shader);
      }
      context.linkProgram(program);
      const places = new Map<string, WebGLUniformLocation | null>();
      const at = (name: string) => {
        if (!places.has(name)) places.set(name, context.getUniformLocation(program, name));
        return places.get(name)!;
      };
      return { program, at };
    };
    steps = { glow: build(GLOW), stars: build(STARS), print: build(PRINT) };
    for (const { program } of Object.values(steps))
      if (!context.getProgramParameter(program, context.LINK_STATUS)) {
        if (!context.isContextLost()) throw new Error(context.getProgramInfoLog(program) ?? "LongExposure: shader failed");
        return;
      }
    // Always the same numbers, so it is always the same sky: this one was picked out of many.
    let seed = 104;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) random();
    context.activeTexture(context.TEXTURE1);
    context.bindTexture(context.TEXTURE_3D, context.createTexture());
    context.texImage3D(context.TEXTURE_3D, 0, context.R16F, 64, 64, 64, 0, context.RED, context.FLOAT, new Float32Array(64 ** 3).map(random));
    context.texParameteri(context.TEXTURE_3D, context.TEXTURE_MIN_FILTER, context.LINEAR);
    context.activeTexture(context.TEXTURE0);
    context.useProgram(steps.glow.program);
    context.uniform1i(steps.glow.at("uNoise"), 1);
    context.useProgram(steps.print.program);
    context.uniform1i(steps.print.at("uStars"), 2);
    gl = context;
    picture = next = undefined;
    if (!canvas.isConnected) {
      canvas.style.opacity = "0";
      scene.append(canvas);
    }
    begin();
  }

  const events = new AbortController();
  const { signal } = events;
  calm.addEventListener("change", play, { signal });
  night.addEventListener("change", turn, { signal });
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
  // Theme switches set one of these on <html>.
  const theme = new MutationObserver(turn);
  theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  // Waits until the size has settled. Until then the old picture stretches.
  const later = () => {
    clearTimeout(wait);
    wait = window.setTimeout(begin, 160);
  };
  let first = true;
  const resized = new ResizeObserver(() => (first ? (first = false) : later()));
  resized.observe(scene);
  start();

  return {
    place(x: number, y: number, tilt: number) {
      const same = [x, y, tilt].every((value, i) => value === spot[i]);
      spot = [x, y, tilt];
      if (!same) (picture ? later : begin)();
    },
    expose(wanted: typeof look, amount: number) {
      look = wanted;
      exposure = amount;
      turn();
    },
    stop() {
      cancelAnimationFrame(raf);
      clearTimeout(wait);
      events.abort();
      theme.disconnect();
      seen.disconnect();
      resized.disconnect();
      // Browsers allow only a few contexts at once: hand this one back.
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    },
  };
}
