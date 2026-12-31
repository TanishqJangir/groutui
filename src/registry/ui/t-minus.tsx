"use client";

import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";

// Starship on its way home, high above the Earth, black heat shield first. Your page goes on top.
export function TMinus({
  sun = 0.5,
  dusk = 0,
  size = 1,
  position,
  speed = 3,
  className = "h-96",
  children,
}: {
  sun?: number;
  dusk?: number;
  size?: number;
  position?: [x: number, y: number];
  speed?: number;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof mountFlight>>(undefined);
  const [x, y] = position ?? [];

  useEffect(() => {
    const view = mountFlight(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(() => viewRef.current?.set({ sun, dusk, speed }), [sun, dusk, speed, size, x, y]);

  return (
    <div className={`relative isolate w-full overflow-clip text-white ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div ref={sceneRef} className="@container-size sticky top-0 h-full max-h-dvh overflow-hidden bg-[#040a14]">
          {/* These two show until the scene is ready, and stay where WebGL 2 is missing. The canvas draws both in the same places. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
          <img
            src="/demo/t-minus/earth.webp"
            alt=""
            className="absolute top-0 left-1/2 aspect-3/2 w-[max(118cqw,162cqh)] max-w-none -translate-x-1/2 -translate-y-[7.5%] [@container(max-aspect-ratio:1/1)]:w-[175cqh] [@container(max-aspect-ratio:1/1)]:-translate-x-[32%] [@container(max-aspect-ratio:1/1)]:-translate-y-[13.5%]"
          />
          {/* The ship hangs by the tip of its nose: 9.6% from the left of its picture, 4.8% from the top. */}
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
          <img
            src="/demo/t-minus/ship.webp"
            alt=""
            className="absolute top-[var(--y,5%)] left-[var(--x,54%)] h-[calc(1.47*min(100cqh,60cqw)*var(--size))] max-w-none -translate-x-[9.6%] -translate-y-[4.8%] [@container(max-aspect-ratio:1/1)]:top-[var(--y,46%)] [@container(max-aspect-ratio:1/1)]:left-[var(--x,34%)] [@container(max-aspect-ratio:1/1)]:h-[calc(1.47*min(145cqw,75cqh)*var(--size))]"
            style={{ "--size": size, ...(position && { "--x": `${position[0] * 100}%`, "--y": `${position[1] * 100}%` }) } as CSSProperties}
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
uniform sampler2D uEarth, uSky, uLow, uHigh; // the ship is lit three times over: by the sky, by a low sun and by a higher one
uniform vec4 uEarthAt, uShipAt; // where each picture lies, in pixels from the bottom left: left, bottom, width, height
uniform float uDrift, uSun, uDusk;
out vec4 colour;

vec3 linear(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 encode(vec3 c) { return mix(c * 12.92, 1.055 * pow(c, vec3(1. / 2.4)) - .055, step(.0031308, c)); }
vec3 film(vec3 x) { x *= .9; return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
// The Earth turns about its own centre, so its edge stays where it is, and the ground near you passes faster than the ground far away.
// The centre and the radius were measured in the photograph, in widths of it. Before the photograph runs out, it melts into itself from the other side.
const vec2 CENTRE = vec2(1.3157, 16.8127);
const float RADIUS = 16.6866;
vec3 below(vec2 q, float phase) {
  vec2 out_ = vec2(q.x, (1. - q.y) / 1.5) - CENTRE;
  float turn = (.5 - fract(phase)) * .14 * mix(.3, 1., smoothstep(0., .5, RADIUS - length(out_))) / RADIUS;
  vec2 p = CENTRE + out_ + turn * vec2(-out_.y, out_.x);
  return linear(texture(uEarth, vec2(p.x, 1. - p.y * 1.5)).rgb);
}
void main() {
  vec2 q = (gl_FragCoord.xy - uEarthAt.xy) / uEarthAt.zw;
  float turned = 1. - abs(2. * fract(uDrift + .5) - 1.);
  vec3 seen = mix(below(q, uDrift), below(q, uDrift + .5), smoothstep(.35, .65, turned));
  seen = mix(seen, mix(seen, vec3(dot(seen, vec3(.3, .6, .1))), .5) * vec3(.2, .34, .62), uDusk);

  vec2 s = (gl_FragCoord.xy - uShipAt.xy) / uShipAt.zw;
  if (s == clamp(s, 0., 1.)) {
    vec4 ship = texture(uSky, s, -.5);
    float light = mix(pow(texture(uLow, s, -.5).r, 2.2), pow(texture(uHigh, s, -.5).r, 2.2), uSun) * .8 / max(ship.a, .35);
    // The sun turns red and goes; moonlight takes its place.
    vec3 source = mix(vec3(1.08, .99, .88), vec3(1.3, .6, .3), uDusk) * pow(1. - uDusk, 1.4) + vec3(.3, .44, .66) * uDusk * uDusk;
    vec3 lit = pow(ship.rgb, vec3(2.2)) * .6 * mix(vec3(1), vec3(.62, .78, 1.02), uDusk) + light * source;
    seen = mix(seen, film(pow(lit * 2.05, vec3(mix(1.34, 1.12, uDusk)))), ship.a);
  }
  float grain = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5;
  colour = vec4(encode(seen) + grain * .01, 1.);
}`;

type View = { sun: number; dusk: number; speed: number };
const UNIFORMS = ["uEarth", "uSky", "uLow", "uHigh", "uEarthAt", "uShipAt", "uDrift", "uSun", "uDusk"] as const;

function mountFlight(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1s";
  const [earth, ship] = scene.querySelectorAll("img");
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGL2RenderingContext | null = null;
  let at: Record<string, WebGLUniformLocation | null> = {};
  let view: View | undefined,
    pictures: HTMLImageElement[] | undefined,
    time = 0,
    last = 0,
    raf = 0,
    skipped = 0,
    stale = true, // a new size or setting has not been drawn yet
    visible = false,
    stopped = false;

  function draw() {
    const { width, height } = canvas,
      ratio = width / scene.clientWidth;
    const home = scene.getBoundingClientRect();
    const place = (name: string, picture: HTMLImageElement) => {
      const box = picture.getBoundingClientRect();
      gl!.uniform4f(at[name], (box.left - home.left) * ratio, (home.bottom - box.bottom) * ratio, box.width * ratio, box.height * ratio);
    };
    gl!.viewport(0, 0, width, height);
    place("uEarthAt", earth);
    place("uShipAt", ship);
    // Half way through its turn the Earth lies exactly where the still one does.
    gl!.uniform1f(at.uDrift, 0.5 + time / 170);
    // The sun creeps over the tiles and back in a little over a minute, at a speed of 1.
    gl!.uniform1f(at.uSun, Math.min(1, Math.max(0, view!.sun + 0.3 * Math.sin(time * 0.09))));
    gl!.uniform1f(at.uDusk, Math.min(1, Math.max(0, view!.dusk)));
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
  }
  function loop(now: number) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    raf = 0;
    if (!gl || !visible || !view || !pictures || !scene.clientHeight) return;
    const moving = !calm.matches && view.speed > 0;
    if (moving) time += step * view.speed;
    // Everything moves so slowly that every second frame is enough.
    if (stale || ++skipped > 1) {
      draw();
      skipped = 0;
      stale = false;
    }
    if (moving) raf = requestAnimationFrame(loop);
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    stale = true;
    raf = visible && gl ? requestAnimationFrame(loop) : 0;
  }
  const density = () => Math.min(devicePixelRatio || 1, 2);
  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    if (!W || !H) return;
    // shortcut: past 8.3 million pixels (4K) it is drawn a little smaller and scaled up; the pictures hold no more detail than that.
    const ratio = Math.min(density(), Math.sqrt(8.3e6 / (W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    // Drawn at once: a new size clears the picture.
    if (gl && view && pictures) draw();
  }
  function start() {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context || !pictures || stopped) return;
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
      throw new Error(context.getProgramInfoLog(program) ?? "TMinus: shader failed");
    context.useProgram(program);
    at = Object.fromEntries(UNIFORMS.map((name) => [name, context.getUniformLocation(program, name)]));
    context.pixelStorei(context.UNPACK_FLIP_Y_WEBGL, true);
    pictures.forEach((picture, unit) => {
      context.uniform1i(at[UNIFORMS[unit]], unit);
      context.activeTexture(context.TEXTURE0 + unit);
      context.bindTexture(context.TEXTURE_2D, context.createTexture());
      context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR_MIPMAP_LINEAR);
      for (const side of [context.TEXTURE_WRAP_S, context.TEXTURE_WRAP_T])
        context.texParameteri(context.TEXTURE_2D, side, unit ? context.CLAMP_TO_EDGE : context.MIRRORED_REPEAT);
      context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, picture);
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

  // shortcut: the half-size pictures are chosen once, from the size at the start; reload the page after a move to a much larger screen.
  const small = ship.getBoundingClientRect().height * density() < 1700 ? "-small" : "";
  // If any picture cannot be loaded, the still ones stay.
  Promise.all(
    ["earth", `ship-sky${small}`, `ship-sun-low${small}`, `ship-sun-high${small}`].map(async (name) => {
      const image = new Image();
      image.src = `/demo/t-minus/${name}.webp`;
      await image.decode();
      return image;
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
