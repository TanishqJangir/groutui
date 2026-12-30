"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

// A long white ship crossing over a world of marbled cloud, which slowly passes beneath it. Your page goes on top.
export function LongShot({
  size = 1,
  position = [0.7, 0.44],
  colours = ["#03100c", "#14602f", "#b4dc3c", "#f0742a"],
  sun = 1,
  glow = 1,
  speed = 1,
  shade = 1,
  className = "h-96",
  children,
}: {
  size?: number;
  position?: [x: number, y: number];
  colours?: [deep: string, cloud: string, crest: string, storm: string];
  sun?: number;
  glow?: number;
  speed?: number;
  shade?: number;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof mountCrossing>>(undefined);
  const [x, y] = position;
  const tones = colours.join();

  useEffect(() => {
    const view = mountCrossing(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(
    () => viewRef.current?.set({ tones: tones.split(",").map(light), sun, glow, speed, shade }),
    [tones, sun, glow, speed, shade, size, x, y],
  );

  return (
    <div className={`relative isolate w-full overflow-clip text-[#f4f7ee] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div
          ref={sceneRef}
          className="@container-size sticky top-0 h-full max-h-dvh overflow-hidden"
          style={{ background: `linear-gradient(100deg, ${colours[0]} 25%, ${colours[1]})` }}
        >
          {/* Shows until the clouds are ready, and stays where WebGL 2 is missing. The canvas draws the ship in the same place. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
          <img
            src="/demo/long-shot/ship-sun.webp"
            alt=""
            // On a tall scene it is larger and lies further down, under the words instead of beside them.
            className="absolute top-(--top) left-(--left) h-[calc(min(150cqh,105cqw)*var(--size))] max-w-none -translate-1/2 [@container(max-aspect-ratio:1/1)]:top-[calc(var(--top)+27cqh)] [@container(max-aspect-ratio:1/1)]:h-[calc(min(95cqh,150cqw)*var(--size))]"
            style={{ "--size": size, "--left": `${x * 100}%`, "--top": `${y * 100}%` } as CSSProperties}
          />
        </div>
      </div>
      {children}
    </div>
  );
}

// "#rrggbb" as linear light.
const light = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const HEAD = `#version 300 es
precision highp float;
uniform sampler2D uNoise; // 128 random numbers each way
// Noise that repeats after "tiles" cells, so that the map of the clouds has no edge.
float noise(vec2 p, vec2 tiles) {
  p = mod(p, tiles);
  vec2 i = floor(p), f = p - i;
  f = f * f * f * (f * (f * 6. - 15.) + 10.);
  vec4 n = vec4(texelFetch(uNoise, ivec2(i) & 127, 0).r, texelFetch(uNoise, ivec2(mod(i + vec2(1, 0), tiles)) & 127, 0).r,
    texelFetch(uNoise, ivec2(mod(i + vec2(0, 1), tiles)) & 127, 0).r, texelFetch(uNoise, ivec2(mod(i + 1., tiles)) & 127, 0).r);
  return mix(mix(n.x, n.y, f.x), mix(n.z, n.w, f.x), f.y);
}
`;

// Baked once: a square of cloud that repeats in both directions. Each point is followed back through a turbulent wind to
// where it came from, and takes the colour of that place: this is what draws the curls out into threads, as in a real sky.
// In red how high and bright the cloud is, in green how much of the storm is in it.
const CLOUDS = `${HEAD}
uniform float uMap;
out vec4 colour;
float layer(vec2 p, vec2 cells, float shift) { return noise(p * cells + shift, cells); }
float stream(vec2 p) {
  return layer(p, vec2(3, 5), 0.) * .13 + layer(p, vec2(8, 10), 3.3) * .062 + layer(p, vec2(19, 22), 7.7) * .025 + layer(p, vec2(43), 1.9) * .0075
    - .011 * cos(p.y * 12.566) - .0045 * cos(p.y * 31.416 + 1.); // jets that run one way and back, as on any large world
}
void main() {
  vec2 p = gl_FragCoord.xy / uMap;
  const float E = .003;
  for (int i = 0; i < 64; i++) {
    vec2 wind = vec2(stream(p + vec2(0, E)) - stream(p - vec2(0, E)), stream(p - vec2(E, 0)) - stream(p + vec2(E, 0))) / (2. * E);
    p += wind * .0042;
  }
  float broad = layer(p, vec2(3, 9), 0.) * .4 + layer(p, vec2(8, 21), 5.) * .33 + layer(p, vec2(26, 47), 9.) * .27;
  // Some of the finest texture was never carried along: it reads as the tops of clouds, not as paint.
  vec2 still = gl_FragCoord.xy / uMap;
  float fine = layer(p, vec2(90, 120), 4.) * .5 + layer(p, vec2(210, 260), 2.) * .3 + layer(mix(still, p, .12), vec2(300), 6.) * .2;
  float storm = smoothstep(.62, .84, layer(p, vec2(3, 4), 17.) * .75 + broad * .3);
  colour = vec4(clamp(broad * .8 + fine * .2, 0., 1.), storm, 0., 1.);
}`;

const SCENE = `${HEAD}
uniform sampler2D uClouds, uSun, uPlanet;
uniform vec2 uSize;
uniform vec4 uShip; // where its picture lies, in pixels from the bottom left: left, bottom, width, height
uniform float uTime, uSunny, uGlow, uShade;
uniform vec3 uTones[4];
out vec4 colour;

vec2 onMap(vec2 pixel) {
  // The deck leans away towards the top, so its far side is smaller.
  vec2 p = (pixel - .5 * uSize) / max(uSize.x * .62, uSize.y);
  p /= 1. + p.y * .28;
  return mat2(.95, -.3, .3, .95) * p * .95 + vec2(.31, .22) + uTime * vec2(.0016, .0007);
}
vec2 windAt(vec2 p) {
  const vec2 e = vec2(.01, 0);
  #define S(q) (noise((q) * vec2(3, 5), vec2(3, 5)) * .13 + noise((q) * vec2(8, 10) + 3.3, vec2(8, 10)) * .062)
  return vec2(S(p + e.yx) - S(p - e.yx), S(p - e) - S(p + e)) / .02;
}
// Slowly wrung by the same kind of wind: two copies that take turns, so neither is ever pulled far.
vec2 cloud(vec2 p, vec2 wind, float blur) {
  float a = fract(uTime / 50.), b = fract(a + .5);
  vec2 one = textureLod(uClouds, p + wind * (a - .5) * .03, blur).rg, two = textureLod(uClouds, p + wind * (b - .5) * .03, blur).rg;
  return mix(one, two, abs(2. * a - 1.));
}
vec3 tone(vec2 c) {
  float v = smoothstep(.2, .92, c.r);
  vec3 t = mix(uTones[0], uTones[1], smoothstep(0., .5, v));
  t = mix(t, uTones[2], pow(smoothstep(.32, 1., v), 1.6));
  return mix(t, mix(uTones[3] * .12, uTones[3], v * v), c.g * .8);
}
void main() {
  vec2 at = gl_FragCoord.xy, here = at / uSize, p = onMap(at);
  vec2 wind = windAt(p);
  float close = max(0., log2(length(dFdx(p)) * float(textureSize(uClouds, 0).x))); // how far the map is shrunk here
  vec2 c = cloud(p, wind, close);
  // Low sun from the upper right: slopes that face it are bright, the others lie in shade.
  float reach = 2. / float(textureSize(uClouds, 0).x), slope = 0.;
  for (int i = 0; i < 3; i++) {
    vec2 to = vec2(.62, .78) * reach * float(1 << (2 * i));
    slope += cloud(p - to, wind, max(close, float(i) * 1.8)).r - cloud(p + to, wind, max(close, float(i) * 1.8)).r;
  }
  // Day on the right and dusk on the left, where the words are. On a tall scene the words are at the top.
  float day = mix(here.x * .85 + here.y * .28, here.x * .5 + (1. - here.y) * .65, smoothstep(1.15, .85, uSize.x / uSize.y));
  day = smoothstep(.12, 1.12, day);
  day = mix(.8, .035 + .95 * day * day, uShade);
  vec3 seen = tone(c) * clamp(1. + slope * 2.4, .3, 2.1) * day;

  vec2 q = (at - uShip.xy) / uShip.zw;
  if (q == clamp(q, 0., 1.)) {
    vec4 sunny = texture(uSun, q), planet = texture(uPlanet, q);
    // The hull takes its colour from the clouds that are passing under it.
    vec3 below = tone(textureLod(uClouds, p, 7.).rg) * 1.5 * mix(.5, 1., day) + .008;
    vec3 hull = pow(sunny.rgb, vec3(2.2)) * 1.36 * uSunny + pow(planet.rgb, vec3(2.2)) * below * 2.2 * uGlow;
    seen = mix(seen, hull, sunny.a);
  }
  seen = seen * (1. + seen * .16) / (1. + seen * .55);
  float grain = fract(sin(dot(at, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  colour = vec4(pow(max(seen, 0.), vec3(1. / 2.2)) + grain * .012, 1.);
}`;

const BANDS = 48; // the clouds are baked in this many frames, so the page never stalls

type View = { tones: number[][]; sun: number; glow: number; speed: number; shade: number };

function mountCrossing(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.6s";
  const ship = scene.querySelector("img")!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGL2RenderingContext | null = null;
  let bake: WebGLProgram, paint: WebGLProgram, frame: WebGLFramebuffer;
  let map = 2048, // pixels across the baked clouds
    band = 0,
    view: View | undefined,
    pictures: HTMLImageElement[] | undefined,
    time = 0,
    last = 0,
    raf = 0,
    skipped = 0,
    stale = true, // a new size or setting has not been drawn yet
    visible = false,
    stopped = false;

  function bakeBand() {
    gl!.useProgram(bake);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, frame);
    gl!.viewport(0, 0, map, map);
    gl!.enable(gl!.SCISSOR_TEST);
    const foot = Math.floor((map * band) / BANDS);
    gl!.scissor(0, foot, map, Math.floor((map * (band + 1)) / BANDS) - foot);
    gl!.uniform1f(gl!.getUniformLocation(bake, "uMap"), map);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    gl!.disable(gl!.SCISSOR_TEST);
    gl!.bindFramebuffer(gl!.FRAMEBUFFER, null);
    if (++band < BANDS) return;
    gl!.activeTexture(gl!.TEXTURE1);
    gl!.generateMipmap(gl!.TEXTURE_2D);
  }
  function draw() {
    const { width, height } = canvas,
      ratio = width / scene.clientWidth;
    const box = ship.getBoundingClientRect(),
      home = scene.getBoundingClientRect();
    const at = (name: string) => gl!.getUniformLocation(paint, name);
    gl!.useProgram(paint);
    gl!.viewport(0, 0, width, height);
    gl!.uniform2f(at("uSize"), width, height);
    gl!.uniform4f(at("uShip"), (box.left - home.left) * ratio, (home.bottom - box.bottom) * ratio, box.width * ratio, box.height * ratio);
    gl!.uniform1f(at("uTime"), time);
    gl!.uniform1f(at("uSunny"), view!.sun);
    gl!.uniform1f(at("uGlow"), view!.glow);
    gl!.uniform1f(at("uShade"), view!.shade);
    gl!.uniform3fv(at("uTones"), view!.tones.flat());
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
  }
  function loop(now: number) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    raf = 0;
    if (!gl || !visible || !view || !pictures || !scene.clientHeight) return;
    const moving = !calm.matches && view.speed > 0;
    if (band < BANDS) bakeBand();
    else {
      if (moving) time += step * view.speed;
      // The clouds move so slowly that every second frame is enough.
      if (stale || ++skipped > 1) {
        draw();
        skipped = 0;
        stale = false;
      }
    }
    if (band < BANDS || stale || moving) raf = requestAnimationFrame(loop);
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
    // shortcut: caps the pixels at a little over 4K; raise it for larger walls.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(8.8e6 / (W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    // Drawn at once: a new size clears the picture.
    if (gl && band === BANDS && view && pictures) draw();
  }
  function start() {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context || !pictures || stopped) return;
    const build = (fragment: string) => {
      const program = context.createProgram();
      for (const [type, source] of [
        [context.VERTEX_SHADER, FULL],
        [context.FRAGMENT_SHADER, fragment],
      ] as const) {
        const shader = context.createShader(type)!;
        context.shaderSource(shader, source);
        context.compileShader(shader);
        context.attachShader(program, shader);
      }
      context.linkProgram(program);
      if (!context.getProgramParameter(program, context.LINK_STATUS) && !context.isContextLost())
        throw new Error(context.getProgramInfoLog(program) ?? "LongShot: shader failed");
      context.useProgram(program);
      ["uNoise", "uClouds", "uSun", "uPlanet"].forEach((name, unit) => context.uniform1i(context.getUniformLocation(program, name), unit));
      return program;
    };
    bake = build(CLOUDS);
    paint = build(SCENE);
    const texture = (unit: number, filter: number, wrap: number) => {
      const made = context.createTexture();
      context.activeTexture(context.TEXTURE0 + unit);
      context.bindTexture(context.TEXTURE_2D, made);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, filter);
      for (const side of [context.TEXTURE_WRAP_S, context.TEXTURE_WRAP_T]) context.texParameteri(context.TEXTURE_2D, side, wrap);
      return made;
    };
    // Always the same numbers, so it is always the same world.
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 9; i++) random();
    texture(0, context.NEAREST, context.REPEAT);
    context.texImage2D(context.TEXTURE_2D, 0, context.R32F, 128, 128, 0, context.RED, context.FLOAT, new Float32Array(128 * 128).map(random));
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MAG_FILTER, context.NEAREST);

    map = Math.min(context.getParameter(context.MAX_TEXTURE_SIZE), Math.max(scene.clientWidth, scene.clientHeight) * devicePixelRatio > 1300 ? 4096 : 2048);
    const clouds = texture(1, context.LINEAR_MIPMAP_LINEAR, context.REPEAT);
    context.texStorage2D(context.TEXTURE_2D, Math.log2(map) + 1, context.RGBA8, map, map);
    frame = context.createFramebuffer();
    context.bindFramebuffer(context.FRAMEBUFFER, frame);
    context.framebufferTexture2D(context.FRAMEBUFFER, context.COLOR_ATTACHMENT0, context.TEXTURE_2D, clouds, 0);

    context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, true);
    pictures.forEach((picture, i) => {
      texture(2 + i, context.LINEAR_MIPMAP_LINEAR, context.CLAMP_TO_EDGE);
      context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, picture);
      context.generateMipmap(context.TEXTURE_2D);
    });
    gl = context;
    band = 0;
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
      canvas.style.opacity = "0";
    },
    { signal },
  );
  canvas.addEventListener("webglcontextrestored", start, { signal });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(scene);
  const resized = new ResizeObserver(() => {
    size();
    if (!raf) play();
  });
  resized.observe(scene);

  // If either picture cannot be loaded, the plain ship and sky stay.
  Promise.all(
    ["ship-sun", "ship-planet"].map(async (name) => {
      const picture = new Image();
      picture.src = `/demo/long-shot/${name}.webp`;
      await picture.decode();
      return picture;
    }),
  ).then(
    (loaded) => {
      pictures = loaded;
      start();
    },
    () => {},
  );

  return {
    set(next: View) {
      view = next;
      play();
    },
    stop() {
      stopped = true;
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
