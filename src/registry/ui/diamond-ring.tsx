"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A total eclipse of the sun. The words go on the dark disc of the moon, and the last bead of sunlight follows the cursor round its edge.
export function DiamondRing({
  size = 1,
  position = [0.5, 0.52],
  angle = 52,
  follow = true,
  diamond = 1,
  corona = 1,
  colour = "#dfe6ff",
  sky = "#0a1233",
  speed = 1,
  className = "h-96",
  children,
}: {
  size?: number;
  position?: [x: number, y: number];
  angle?: number;
  follow?: boolean;
  diamond?: number;
  corona?: number;
  colour?: string;
  sky?: string;
  speed?: number;
  className?: string;
  children?: ReactNode;
}) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<ReturnType<typeof mountEclipse>>(undefined);
  const [x, y] = position;

  useEffect(() => {
    const view = mountEclipse(sceneRef.current!);
    viewRef.current = view;
    return () => view.stop();
  }, []);
  useEffect(
    () => viewRef.current?.set({ size, x, y, angle: (angle * Math.PI) / 180, follow, diamond, corona, colour: light(colour), sky: light(sky), speed }),
    [size, x, y, angle, follow, diamond, corona, colour, sky, speed],
  );

  return (
    <div className={`relative isolate w-full overflow-clip text-[#f3f1ec] ${className}`}>
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Stays in the window while a long page scrolls over it, so it never needs more pixels than that. */}
        <div
          ref={sceneRef}
          className="@container-size sticky top-0 h-full max-h-dvh overflow-hidden"
          // Shows until the scene has been drawn, and stays where WebGL 2 is missing.
          style={{
            background: `radial-gradient(circle at ${x * 100}% ${y * 100}%, #04050a calc(min(37cqh, 45cqw) * ${size}), ${colour} calc(min(37cqh, 45cqw) * ${size} + 1px), ${sky} calc(min(54cqh, 66cqw) * ${size}))`,
          }}
        />
      </div>
      {children}
    </div>
  );
}

// "#rrggbb" as linear light.
const light = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2);

const FULL = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const SCENE = `#version 300 es
precision highp float;
uniform vec2 uSize, uCentre; // in pixels, from the bottom left
uniform float uRadius, uTime, uAngle, uDiamond, uCorona;
uniform vec3 uColour, uSky;
out vec4 colour;

float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float noise(vec2 p) {
  vec2 i = floor(p), f = p - i;
  f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}

// The sun's magnetic field, the way astronomers sketch it: a sum of poles that opens out into the wind at "EDGE" radii.
// x: a number that stays the same all along a line of the field, so noise of it draws threads. y: how much the field points outwards.
const float EDGE = 1.62;
vec2 field(float r, float a) {
  const float size[7] = float[7](.5, .62, .5, .42, .4, .34, .26), turn[7] = float[7](1.2, .35, 2.4, 4.4, .9, 3.1, 5.2);
  float q = min(r, EDGE), line = 0., out_ = 0.;
  for (int i = 0; i < 7; i++) {
    float n = float(i + 1), in_ = pow(q, -n), far = pow(q / EDGE, n) * pow(EDGE, -n), t = n * a + turn[i];
    line += size[i] * sin(t) * (in_ + far);
    out_ += size[i] * cos(t) * n * (in_ + far);
  }
  return vec2(line, out_);
}

void main() {
  vec2 p = (gl_FragCoord.xy - uCentre) / uRadius, to = vec2(cos(uAngle), sin(uAngle));
  float pixel = 1. / uRadius;
  // The moon is a hair to the side of the sun, away from the bead.
  vec2 s = p - to * .006;
  float r = max(length(s), 1.), a = atan(s.y, s.x), near = dot(normalize(p), to);

  vec2 f = field(r, a);
  float spread = 1.15 / pow(min(r, EDGE), 1.25);
  float streamer = exp(-pow(f.y / (spread * (r > EDGE ? EDGE / r : 1.) * 1.1), 2.));
  // Threads along the field, finer and finer, with knots that drift out along them.
  float threads = 0., weight = .5, scale = 9.;
  for (int i = 0; i < 5; i++) {
    float wide = fwidth(f.x) * scale;
    threads += (noise(vec2(f.x * scale + float(i) * 7.3, log(r) * 2.4 - uTime * .035 + float(i))) - .5) * weight * smoothstep(1.2, .3, wide);
    weight *= .74;
    scale *= 2.15;
  }
  float ray = max(0., 1. + threads * 2.3);
  float body = .95 * pow(r, -15.) + (.03 + .4 * streamer) * pow(r, -5.) + .02 * streamer * pow(r, -1.2) * smoothstep(4.5, 1., r);
  float glow = body * ray * ray * uCorona;

  // Venus, and the few stars that come out.
  vec3 seen = uSky * (.34 + 2.2 * exp(-1.7 * (r - 1.))) ;
  vec2 cell = floor(gl_FragCoord.xy / (uRadius * .16)), inside = fract(gl_FragCoord.xy / (uRadius * .16)) - .5;
  float pick = hash(cell + 3.7);
  float star = smoothstep(.72, 1., pick) * exp(-dot(inside - (vec2(hash(cell + 9.), hash(cell + 21.)) - .5) * .7, inside - (vec2(hash(cell + 9.), hash(cell + 21.)) - .5) * .7) * 3500.);
  seen += star * .7 * smoothstep(1.4, 2.6, r);
  seen += mix(uColour, vec3(1), exp(-5. * (r - 1.))) * glow;

  // The thin red skin of the sun, with a few flames standing on it. It shows most on the side of the bead.
  float high = r - 1., flame = pow(noise(vec2(a * 5. + 2., 1.)), 9.) * .13 * (.5 + .6 * noise(vec2(a * 60., uTime * .12)));
  float red = smoothstep(.0045 + flame, .001 + flame * .55, high) * smoothstep(-.9, .7, near);
  seen = mix(seen, vec3(1., .02, .07) * (1. + .6 * noise(vec2(a * 160., high * 90.))), red * .8);

  // The moon, with mountains on its edge, faintly lit by the earth.
  float edge = 1. - .0016 * noise(vec2(atan(p.y, p.x) * 46., 5.)) - .0009 * noise(vec2(atan(p.y, p.x) * 130., 2.));
  float moon = smoothstep(edge + pixel, edge - pixel, length(p));
  float ground = noise(p * 2.6 + 4.) * .6 + noise(p * 6.3) * .3 + noise(p * 17.) * .1;
  vec3 dark = uSky * .05 + vec3(.0016) + (uSky + .02) * .05 * smoothstep(.35, .7, ground) + uSky * .22 * pow(clamp(length(p), 0., 1.), 14.);
  seen = mix(seen, dark, moon);

  // The last of the sunlight: beads between the mountains, and the one great stone.
  vec2 off = p - to * 1.001;
  float d = length(off), along = acos(clamp(near, -1., 1.));
  float bead = smoothstep(.45, .8, noise(vec2(atan(p.y, p.x) * 34., 8.))) * exp(-pow(along / .17, 2.)) * smoothstep(.012, .002, abs(length(p) - 1.002));
  float twinkle = 1. + .06 * sin(uTime * 1.7) + .04 * sin(uTime * 4.1);
  float stone = .0046 / (d * d + .0006) + .034 / (d + .12) * exp(-d * 1.7);
  float spokes = 0.;
  vec2 turned = mat2(.966, -.259, .259, .966) * off;
  for (int i = 0; i < 3; i++) {
    float t = float(i) * 1.0472;
    vec2 way = vec2(cos(t), sin(t));
    float across = abs(dot(turned, vec2(-way.y, way.x))), length_ = abs(dot(turned, way));
    spokes += exp(-across * 150. / (1. + length_ * 2.)) * exp(-length_ * 5.2);
  }
  // Inside the disc it is held back, so that words stay clear.
  float held = mix(1., .07, moon * smoothstep(.0, .24, d));
  seen += (vec3(1, .97, .92) * (stone + spokes * .42) + vec3(1, .9, .8) * bead * 3.) * uDiamond * twinkle * held;

  seen = 1. - exp(-seen * 1.25);
  float grain = hash(gl_FragCoord.xy + 17.) - .5;
  colour = vec4(pow(seen, vec3(1. / 2.2)) + grain * .014, 1.);
}`;

type View = {
  size: number;
  x: number;
  y: number;
  angle: number;
  follow: boolean;
  diamond: number;
  corona: number;
  colour: number[];
  sky: number[];
  speed: number;
};

function mountEclipse(scene: HTMLDivElement) {
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;opacity:0;transition:opacity 1.2s";
  scene.append(canvas);
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGL2RenderingContext | null = null;
  let at: Record<string, WebGLUniformLocation | null> = {};
  let view: View | undefined,
    pointed: number | undefined, // where the cursor asks the bead to be
    angle: number | undefined,
    time = 0,
    last = 0,
    raf = 0,
    skipped = 0,
    stale = true,
    visible = false;

  function draw() {
    const { width, height } = canvas,
      { size, x, y } = view!;
    gl!.viewport(0, 0, width, height);
    gl!.uniform2f(at.uSize, width, height);
    gl!.uniform2f(at.uCentre, x * width, (1 - y) * height);
    gl!.uniform1f(at.uRadius, Math.min(0.37 * height, 0.45 * width) * size);
    gl!.uniform1f(at.uTime, time);
    gl!.uniform1f(at.uAngle, angle!);
    gl!.uniform1f(at.uDiamond, view!.diamond);
    gl!.uniform1f(at.uCorona, view!.corona);
    gl!.uniform3fv(at.uColour, view!.colour);
    gl!.uniform3fv(at.uSky, view!.sky);
    gl!.drawArrays(gl!.TRIANGLES, 0, 3);
    canvas.style.opacity = "1";
  }
  function loop(now: number) {
    const step = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    raf = 0;
    if (!gl || !visible || !view || !scene.clientHeight) return;
    const moving = !calm.matches && view.speed > 0;
    if (moving) time += step * view.speed;
    // Round the shorter way, quickly at first and then settling.
    const wanted = view.follow && pointed !== undefined ? pointed : view.angle;
    angle ??= wanted;
    const gap = Math.atan2(Math.sin(wanted - angle), Math.cos(wanted - angle)),
      travelling = Math.abs(gap) > 0.0005;
    angle += calm.matches ? gap : gap * (1 - Math.exp(-step * 3.2));
    // At rest the light changes so slowly that every second frame is enough.
    if (stale || travelling || ++skipped > 1) {
      draw();
      skipped = 0;
      stale = false;
    }
    if (moving || travelling) raf = requestAnimationFrame(loop);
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
    // shortcut: past 3.7 million pixels it is drawn a little smaller and scaled up; raise it for strong GPUs.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(3.7e6 / (W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    // Drawn at once: a new size clears the picture.
    if (gl && view && angle !== undefined) draw();
  }
  function start() {
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context) return;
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
      throw new Error(context.getProgramInfoLog(program) ?? "DiamondRing: shader failed");
    context.useProgram(program);
    at = Object.fromEntries(
      ["uSize", "uCentre", "uRadius", "uTime", "uAngle", "uDiamond", "uCorona", "uColour", "uSky"].map((name) => [name, context.getUniformLocation(program, name)]),
    );
    gl = context;
    size();
    play();
  }

  const events = new AbortController();
  const { signal } = events;
  addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" || !view?.follow || !visible) return;
      const box = scene.getBoundingClientRect();
      const dx = event.clientX - box.left - view.x * box.width,
        dy = view.y * box.height - (event.clientY - box.top);
      // Over the middle of the disc there is no clear direction, so the bead stays where it is.
      if (Math.hypot(dx, dy) < Math.min(box.width, box.height) * 0.12) return;
      pointed = Math.atan2(dy, dx);
      if (!raf) play();
    },
    { signal, passive: true },
  );
  document.documentElement.addEventListener(
    "pointerleave",
    () => {
      pointed = undefined;
      if (!raf) play();
    },
    { signal },
  );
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
  start();

  return {
    set(next: View) {
      view = next;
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
