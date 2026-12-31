"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

// Half the Earth, risen over the bottom edge and turning from day into night. Your page goes on top.
export function Earthrise({
  size = 1,
  sun = 60,
  speed = 1,
  className = "h-96",
  children,
}: {
  size?: number;
  sun?: number;
  speed?: number;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof mountEarth>>(undefined);

  useEffect(() => {
    const view = mountEarth(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(() => viewRef.current?.set({ sun, speed }), [sun, speed, size]);

  return (
    <div className={`relative isolate w-full overflow-clip text-white ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div ref={sceneRef} className="@container-size sticky top-0 h-full max-h-dvh overflow-hidden bg-[#020409]">
          {/* A plain blue dome until the maps have loaded, and where WebGL 2 is missing. The canvas draws the Earth in the same place. */}
          <div
            className="absolute top-full left-1/2 aspect-square w-[calc(2*var(--size)*min(54cqh,max(46cqw,30cqh)))] -translate-1/2 rounded-full bg-[radial-gradient(circle_at_22%_22%,#2f6fb5,#0c2a55_38%,#030814_68%)] shadow-[0_0_60px_-6px_#3d8bff]"
            style={{ "--size": size } as CSSProperties}
          />
        </div>
      </div>
      {children}
    </div>
  );
}

const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const SCENE = `#version 300 es
precision highp float;
uniform sampler2D uGround, uClouds, uLights;
uniform vec3 uEarth; // centre and radius, in pixels from the bottom left
uniform vec2 uTurn; // how far the ground and the clouds have come round, in turns
uniform vec3 uSun; // the way to the sun; x is right, y is up, z is towards you
uniform float uDot; // pixels in a CSS pixel
out vec4 colour;

const float PI = 3.14159265;
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 film(vec3 x) { return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }

// The axis leans to the right, and its north end a little away from you, so the pole stays out of sight.
vec3 toGlobe(vec3 v) {
  const float a = .3, b = .16;
  v.xy = mat2(cos(a), sin(a), -sin(a), cos(a)) * v.xy;
  v.yz = mat2(cos(b), -sin(b), sin(b), cos(b)) * v.yz;
  return v;
}

vec3 stars(vec2 p) {
  vec2 cell = floor(p / 46.), at = fract(p / 46.);
  float luck = hash(cell);
  vec2 home = .15 + .7 * vec2(hash(cell + 7.3), hash(cell + 3.1));
  float spot = smoothstep(1.1, .2, length(at - home) * 46.);
  return mix(vec3(.7, .82, 1.), vec3(1., .9, .76), hash(cell + 1.7)) * spot * step(.62, luck) * mix(.07, .6, pow(hash(cell + 9.2), 4.));
}

void main() {
  vec2 p = (gl_FragCoord.xy - uEarth.xy) / uEarth.z;
  float r = length(p);
  vec2 q = p * min(1., .9995 / max(r, 1e-4));
  vec3 n = vec3(q, sqrt(1. - dot(q, q)));
  float sun = dot(n, uSun);

  // Where on the map this is. The step in longitude at the date line must not count as a slope, or a seam shows there.
  vec3 g = toGlobe(n), s = toGlobe(uSun);
  vec2 map = vec2(atan(g.x, g.z) / (2. * PI) + .5, asin(clamp(g.y, -1., 1.)) / PI + .5);
  vec2 dx = dFdx(map), dy = dFdy(map);
  dx.x -= round(dx.x);
  dy.x -= round(dy.x);
  vec2 land = map - vec2(uTurn.x, 0.), sky = map - vec2(uTurn.y, 0.);

  // The way to the sun along the ground, on the map: clouds throw their shadows away from it and catch the light on that side.
  vec3 east = normalize(vec3(g.z, 0., -g.x)), north = cross(g, east);
  vec2 sunward = vec2(dot(s, east) / (2. * max(.2, length(g.xz))), dot(s, north)) / PI;

  vec3 ground = pow(textureGrad(uGround, land, dx, dy).rgb, vec3(2.2));
  float cloud = textureGrad(uClouds, sky, dx, dy).r;
  float above = textureGrad(uClouds, sky + sunward * .006, dx, dy).r;
  float shadow = textureGrad(uClouds, sky + sunward * .011, dx, dy).r;
  float town = textureGrad(uLights, land, dx, dy).r;

  float day = smoothstep(-.06, .3, sun) * (.35 + .75 * max(sun, 0.));
  float dusk = smoothstep(-.12, .04, sun) * smoothstep(.2, .03, sun);
  vec3 light = mix(vec3(1.08, 1.02, .95), vec3(1.2, .6, .32), dusk * .85);

  float sea = smoothstep(.0, .035, ground.b - ground.r) * (1. - cloud);
  float glint = pow(max(0., dot(reflect(-uSun, n), vec3(0., 0., 1.))), 70.);
  vec3 lit = ground * 1.85 * (1. - .62 * shadow * (1. - cloud)) + sea * glint * vec3(.42, .34, .22);
  float bright = pow(cloud, 1.15);
  lit = mix(lit, vec3(.86, .9, .96) * clamp(.86 + (cloud - above) * 1.5, .35, 1.5), bright * .94);
  vec3 seen = lit * light * day;

  // Night: a little moonlight, and the towns, which show through thin cloud.
  float night = smoothstep(.1, -.12, sun);
  seen += (ground * .35 + bright * .045) * vec3(.16, .26, .5) * (.25 + night) * .6;
  seen += night * (1. - .8 * bright) * (vec3(1., .62, .26) * town * 1.5 + vec3(1., .86, .62) * pow(town, 3.) * 2.4);

  // The air: thicker the more sideways you look through it, blue by day and red where the sun is setting.
  float side = 1. - n.z;
  float airy = smoothstep(-.22, .45, sun);
  vec3 blue = mix(vec3(.1, .3, .95), vec3(.3, .62, 1.), airy);
  seen = mix(seen, blue * .85, airy * (.07 + .75 * pow(side, 3.2)));
  seen += vec3(1., .34, .1) * dusk * pow(side, 3.) * .16;
  seen += vec3(.03, .07, .16) * pow(side, 5.) * night;

  // Around it: a thin bright line, and a wide faint glow.
  float up = max(0., r - 1.);
  float rim = smoothstep(-.3, .55, dot(p / max(r, 1e-4), uSun.xy));
  vec3 space = vec3(.0012, .002, .0045) + stars(gl_FragCoord.xy / uDot) * (1. - .8 * rim * exp(-up * 6.));
  space += rim * (mix(vec3(.1, .32, 1.), vec3(.45, .75, 1.), exp(-up * 160.)) * exp(-up * 62.) * .95 + vec3(.06, .19, .62) * exp(-up * 9.) * .2);

  seen = mix(space, seen, clamp((1. - r) * uEarth.z + .5, 0., 1.));
  seen = pow(film(seen), vec3(1. / 2.2));
  colour = vec4(seen + (hash(gl_FragCoord.xy) - .5) / 160., 1.);
}`;

type View = { sun: number; speed: number };
const MAPS = ["ground", "clouds", "lights"] as const;
const UNIFORMS = ["uGround", "uClouds", "uLights", "uEarth", "uTurn", "uSun", "uDot"] as const;

function mountEarth(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1s";
  const dome = scene.firstElementChild!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGL2RenderingContext | null = null;
  let at: Record<string, WebGLUniformLocation | null> = {};
  let view: View | undefined,
    maps: HTMLImageElement[] | undefined,
    time = 0,
    last = 0,
    raf = 0,
    visible = false,
    stopped = false;

  function draw() {
    const ratio = canvas.width / scene.clientWidth;
    const home = scene.getBoundingClientRect(),
      box = dome.getBoundingClientRect();
    gl!.viewport(0, 0, canvas.width, canvas.height);
    gl!.uniform3f(at.uEarth, (box.left + box.width / 2 - home.left) * ratio, (home.bottom - box.top - box.height / 2) * ratio, (box.width / 2) * ratio);
    // It opens on Europe and Africa by day, with the lights of India coming on. The clouds get ahead of the ground a little.
    const turns = time / 150;
    gl!.uniform2f(at.uTurn, (turns - 0.12) % 1, (turns * 1.04 - 0.12) % 1);
    const angle = (view!.sun * Math.PI) / 180,
      flat = Math.cos(0.3);
    gl!.uniform3f(at.uSun, -Math.sin(angle) * flat, Math.sin(0.3), Math.cos(angle) * flat);
    gl!.uniform1f(at.uDot, ratio);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
  }
  function loop(now: number) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    raf = 0;
    if (!gl || !visible || !view || !scene.clientHeight) return;
    const moving = !calm.matches && view.speed !== 0;
    if (moving) time += step * view.speed;
    draw();
    if (moving) raf = requestAnimationFrame(loop);
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    raf = visible && gl ? requestAnimationFrame(loop) : 0;
  }
  const density = () => Math.min(devicePixelRatio || 1, 2);
  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!W || !H) return;
    // shortcut: past 8.3 million pixels (4K) it is drawn a little smaller and scaled up; the maps hold no more detail than that.
    const ratio = Math.min(density(), Math.sqrt(8.3e6 / (W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    // Drawn at once: a new size clears the picture.
    if (gl && view) draw();
  }
  function start() {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context || !maps || stopped) return;
    const program = context.createProgram();
    for (const [type, source] of [
      [context.VERTEX_SHADER, FULL],
      [context.FRAGMENT_SHADER, SCENE],
    ] as const) {
      const shader = context.createShader(type)!;
      context.shaderSource(shader, source);
      context.compileShader(shader);
      context.attachShader(program, shader);
    }
    context.linkProgram(program);
    if (!context.getProgramParameter(program, context.LINK_STATUS) && !context.isContextLost())
      throw new Error(context.getProgramInfoLog(program) || "Earthrise: shader failed");
    context.useProgram(program);
    at = Object.fromEntries(UNIFORMS.map((name) => [name, context.getUniformLocation(program, name)]));
    context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, true);
    // Keeps the land sharp towards the edge, where the map is seen at a slant.
    const slant = context.getExtension("EXT_texture_filter_anisotropic");
    maps.forEach((map, unit) => {
      context.uniform1i(at[UNIFORMS[unit]], unit);
      context.activeTexture(context.TEXTURE0 + unit);
      context.bindTexture(context.TEXTURE_2D, context.createTexture());
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR_MIPMAP_LINEAR);
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_WRAP_T, context.CLAMP_TO_EDGE);
      if (slant) context.texParameteri(context.TEXTURE_2D, slant.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      if (unit) context.texImage2D(context.TEXTURE_2D, 0, context.R8, context.RED, context.UNSIGNED_BYTE, map);
      else context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, map);
      context.generateMipmap(context.TEXTURE_2D);
    });
    gl = context;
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

  // shortcut: the half-size maps are chosen once, from the size at the start; reload the page after a move to a much larger screen.
  const small = dome.getBoundingClientRect().width * density() < 800 ? "-small" : "";
  // If a map cannot be loaded, the plain dome stays.
  Promise.all(
    MAPS.map(async (name) => {
      const image = new Image();
      image.src = `/demo/earthrise/${name}${small}.webp`;
      await image.decode();
      return image;
    }),
  ).then(
    (loaded) => {
      maps = loaded;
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
