"use client";

import { useEffect, useRef } from "react";

export type PoolFooterLink = { label: string; href: string };

const DROPS = 16;

const vertex = "attribute vec2 at;void main(){gl_Position=vec4(at,0.,1.);}";

// Everything is in CSS pixels, y down.
const fragment = `
precision highp float;
uniform vec2 size;
uniform float ratio, time, stir, night, tile;
uniform vec4 drops[${DROPS}];
uniform sampler2D word;

float hash(vec2 p) {
  p = fract(p * vec2(.1031, .1130));
  p += dot(p, p.yx + 33.33);
  return fract((p.x + p.y) * p.x);
}

// How far the swell bends a ray at p.
vec2 swell(vec2 p) {
  vec2 bend = vec2(0.);
  p += 26. * sin(p.yx * vec2(.0071, .0093) + time * vec2(.21, -.17));
  for (int i = 0; i < 5; i++) {
    float n = float(i), a = n * 2.4 + .5, k = .021 + .008 * n;
    vec2 d = vec2(cos(a), sin(a));
    bend += d / k * cos(dot(p, d) * k + time * (.55 + .12 * n) + n * 1.7);
  }
  return bend * .0053 * tile * stir;
}

// The same for the rings of the drops, and in z how tightly they pack the light.
vec3 rings(vec2 p) {
  vec2 bend = vec2(0.);
  float pack = 0.;
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 drop = drops[i];
    float age = time - drop.z;
    if (drop.w == 0. || age > 4.) continue;
    vec2 away = p - drop.xy;
    float far = length(away) + .001, s = far - 150. * age;
    if (abs(s) > 110.) continue;
    float c = drop.w * exp(-1.25 * age - s * s / 2400.) * smoothstep(0., .12, age);
    bend += away / far * c * 2.4 * cos(s * .16);
    pack += c * sin(s * .16);
  }
  return vec3(bend, pack);
}

// Light gathers along the borders between slowly wandering cells: 0 inside them, 1 on a border.
float web(vec2 p, float t) {
  p += .22 * sin(p.yx * 2.3 + vec2(t, -t * .8)) + .09 * sin(p.yx * 5.1 - vec2(t * 1.3, t));
  vec2 cell = floor(p), at = fract(p);
  float near = 9., next = 9.;
  for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
    vec2 to = vec2(float(x), float(y));
    float n = hash(cell + to + 19.) * 6.283, m = hash(cell + to + 57.) * 6.283;
    float d = length(to + .5 + .42 * vec2(sin(t + n), cos(t * .9 + m)) - at);
    if (d < near) { next = near; near = d; } else next = min(next, d);
  }
  float gap = next - near;
  // Wider and softer under the lamps than under the sun.
  return mix(.72, .5, night) / (1. + gap * gap * mix(420., 150., night)) + mix(.28, .4, night) * exp(-gap * mix(5.5, 4., night));
}

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  vec3 ring = rings(p);
  vec2 bend = swell(p) + ring.xy;
  vec2 floorAt = p + bend;

  float wide = tile * 9.5;
  vec2 rays = floorAt + bend * 1.6;
  float light = web(rays / wide, time * .55) + .5 * web(rays / wide * 1.7 + 7.3, -time * .7);
  light = light * light * 1.5 + light * .35 + max(ring.z, 0.) * 1.1;

  vec2 cell = floor(floorAt / tile), off = abs(fract(floorAt / tile) - .5);
  float grout = smoothstep(.5 - 1.5 / tile, .5 - .5 / tile, max(off.x, off.y));
  vec2 ink = texture2D(word, floorAt / size).rg;
  grout = max(grout, ink.g);
  float tone = hash(cell), other = hash(cell + 71.);

  vec3 day = mix(vec3(.25, .68, .90), vec3(.38, .77, .94), tone);
  day = mix(day, vec3(.17, .59, .87), step(.86, other));
  vec3 dusk = mix(vec3(.022, .15, .36), vec3(.040, .23, .49), tone);
  dusk = mix(dusk, vec3(.016, .10, .28), step(.84, other));
  vec3 pale = mix(vec3(.97, .99, 1.), vec3(.66, .86, 1.), night) * (.92 + .08 * tone);
  vec3 colour = mix(mix(day, dusk, night), pale, ink.r);
  vec3 joint = mix(mix(vec3(.60, .87, .96), vec3(.62, .82, .92), ink.r), vec3(.010, .065, .19), night);
  colour = mix(colour, joint, grout * mix(.8, .75, night));

  // By day the sun is over all of it. At night lamps low in the far wall light the floor, and the top stays dark.
  vec2 lamp = vec2((p.x / size.x - .5) * 1.5, p.y / size.y - 1.02);
  float lit = mix(1., .3 + 1.15 * exp(-dot(lamp, lamp) * 1.9), night);
  colour *= lit * mix(.88 + .1 * ink.r + .22 * light, .72 + .62 * light, night);
  colour += mix(vec3(.20, .17, .10), vec3(.05, .20, .25) * lit, night) * light * mix(.55, .8, night);

  // The shade of the pool's edge.
  colour *= mix(.62, 1., smoothstep(0., 34., p.y + bend.y));
  gl_FragColor = vec4(colour, 1.);
}`;

// The water, on a canvas over the whole footer, with `text` laid in the tiles where the `[data-word]` box beside it is.
function Pool({ text }: { text: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // A new canvas each time: Next keeps the last pages hidden, and theirs must not hold on to a WebGL context,
    // since past 16 Chrome ends the oldest ones.
    const canvas = document.createElement("canvas");
    canvas.className = "size-full";
    // The canvas has no text, so its text colour is free to tell which side of light-dark() the page is on.
    canvas.style.color = "light-dark(#fff, #000)";
    ref.current!.append(canvas);
    const pool = ref.current!.parentElement!;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const drops = new Float32Array(DROPS * 4);
    let next = 0;
    let seen = -1;
    let frame = 0;
    let last = 0;
    let time = 40;
    let ended = false;
    let gl: WebGLRenderingContext | null = null;
    let at: Record<string, WebGLUniformLocation | null> = {};
    let ratio = 1;

    const setUp = () => {
      gl ??= canvas.getContext("webgl", { antialias: false, powerPreference: "low-power" });
      if (!gl) return;
      const program = gl.createProgram();
      for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        gl.attachShader(program, shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        if (!gl.isContextLost()) console.error(gl.getProgramInfoLog(program));
        gl = null;
        return;
      }
      gl.useProgram(program);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(gl.getAttribLocation(program, "at"), 2, gl.FLOAT, false, 0, 0);
      at = Object.fromEntries(["size", "ratio", "time", "stir", "night", "tile", "drops"].map((name) => [name, gl!.getUniformLocation(program, name)]));
      gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      for (const [name, value] of [
        [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
        [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      ]) gl.texParameteri(gl.TEXTURE_2D, name, value);
      fit();
    };

    const draw = () => {
      if (!gl || gl.isContextLost()) return;
      // Rough when it first comes into view, and calm enough to read a moment later.
      const calm = seen < 0 || still ? 1 : Math.min((time - seen) / 2.6, 1);
      gl.uniform1f(at.time, time);
      gl.uniform1f(at.stir, 1 + 2.4 * (1 - calm) ** 3);
      gl.uniform1f(at.night, getComputedStyle(canvas).color === "rgb(0, 0, 0)" ? 1 : 0);
      gl.uniform4fv(at.drops, drops);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    // Letters in red, and the joint cut around them in green.
    const layWord = () => {
      const box = pool.querySelector<HTMLElement>("[data-word]");
      if (!gl || !box) return;
      const page = document.createElement("canvas");
      page.width = canvas.width;
      page.height = canvas.height;
      const ink = page.getContext("2d")!;
      ink.scale(ratio, ratio);
      ink.fillStyle = "#000";
      ink.fillRect(0, 0, page.width, page.height);
      const font = (px: number) => `700 ${px}px ${getComputedStyle(canvas).fontFamily}`;
      ink.font = font(100);
      ink.letterSpacing = "-4px";
      const wide = ink.measureText(text);
      const to = box.getBoundingClientRect();
      const from = pool.getBoundingClientRect();
      const across = wide.actualBoundingBoxLeft + wide.actualBoundingBoxRight;
      const high = wide.actualBoundingBoxAscent + wide.actualBoundingBoxDescent;
      // A very short name stops growing here, before it takes over the page.
      const shape = Math.max(across / high, 3.4);
      box.style.aspectRatio = `${shape}`;
      const px = (100 * to.width) / shape / high;
      ink.font = font(px);
      ink.letterSpacing = `${-0.04 * px}px`;
      ink.translate(to.left - from.left + (wide.actualBoundingBoxLeft * px) / 100, to.top - from.top + (wide.actualBoundingBoxAscent * px) / 100);
      ink.strokeStyle = "#0f0";
      ink.lineWidth = 3;
      ink.lineJoin = "round";
      ink.strokeText(text, 0, 0);
      ink.fillStyle = "#f00";
      ink.fillText(text, 0, 0);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, page);
    };

    const fit = () => {
      if (!gl || !pool.clientWidth) return;
      ratio = Math.min(devicePixelRatio, 1.5);
      canvas.width = Math.round(pool.clientWidth * ratio);
      canvas.height = Math.round(pool.clientHeight * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(at.size, pool.clientWidth, pool.clientHeight);
      gl.uniform1f(at.ratio, ratio);
      gl.uniform1f(at.tile, pool.clientWidth < 640 ? 10 : 16);
      layWord();
      draw();
    };

    const drip = (x: number, y: number, strength: number) => {
      drops.set([x, y, time, strength], next * 4);
      next = (next + 1) % DROPS;
    };

    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      time += Math.min((now - last) / 1000, 0.05);
      last = now;
      draw();
    };

    // Set up just before it is scrolled to, and run only while it can be seen.
    const near = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) return;
      near.disconnect();
      setUp();
      sizes.observe(pool);
      document.fonts.load(`700 100px ${getComputedStyle(canvas).fontFamily}`, text).then(() => !ended && fit());
    }, { rootMargin: "500px" });
    const sizes = new ResizeObserver(fit);
    const view = new IntersectionObserver(([{ isIntersecting }]) => {
      cancelAnimationFrame(frame);
      if (!isIntersecting || still) return;
      if (seen < 0) {
        seen = time;
        drip(pool.clientWidth / 2, pool.clientHeight * 0.62, 1.5);
      }
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }, { threshold: 0.15 });
    near.observe(pool);
    view.observe(pool);

    let from = [-99, -99];
    const move = (event: PointerEvent) => {
      const { left, top } = pool.getBoundingClientRect();
      const [x, y] = [event.clientX - left, event.clientY - top];
      const press = event.type === "pointerdown";
      if (!press && Math.hypot(x - from[0], y - from[1]) < 48) return;
      from = [x, y];
      drip(x, y, press ? 1.4 : 0.55);
    };
    const lost = (event: Event) => event.preventDefault();
    if (!still) {
      pool.addEventListener("pointermove", move);
      pool.addEventListener("pointerdown", move);
    }
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", draw);
    // Theme switches set one of these on <html>.
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] });
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", setUp);

    return () => {
      ended = true;
      cancelAnimationFrame(frame);
      near.disconnect();
      sizes.disconnect();
      view.disconnect();
      theme.disconnect();
      scheme.removeEventListener("change", draw);
      pool.removeEventListener("pointermove", move);
      pool.removeEventListener("pointerdown", move);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", setUp);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
      canvas.remove();
    };
  }, [text]);

  return <div ref={ref} aria-hidden="true" className="absolute inset-0 -z-10" />;
}

// The end of a page as a tiled pool: your links in the water, and your name laid in the tiles of its floor.
export function PoolFooter({
  name,
  tagline,
  columns,
  note,
  className = "",
}: {
  name: string;
  tagline?: string;
  columns: PoolFooterLink[][];
  note?: string;
  className?: string;
}) {
  return (
    <footer
      className={`@container relative isolate flex w-full flex-col overflow-hidden bg-[light-dark(#53b8e4,#071c4c)] text-[light-dark(#021a2b,#eef6ff)] ${className}`}
    >
      <Pool text={name} />
      <div className="mx-auto flex w-full max-w-[1400px] flex-1 flex-col px-5 pt-14 pb-8 @2xl:px-8 @5xl:px-12 @5xl:pt-20 @5xl:pb-10">
        <div className="flex flex-wrap justify-between gap-x-16 gap-y-10">
          {tagline && (
            <p className="max-w-[17ch] text-2xl leading-[1.15] font-[540] tracking-[-0.03em] text-balance @5xl:text-[2rem]">{tagline}</p>
          )}
          <nav aria-label="Footer" className="flex flex-wrap gap-x-14 text-[15px] font-medium @2xl:gap-x-20">
            {columns.map((links, i) => (
              <ul key={i}>
                {links.map(({ label, href }) => (
                  <li key={label}>
                    <a
                      href={href}
                      className="inline-block rounded-sm py-1.5 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                    >
                      {label}
                    </a>
                  </li>
                ))}
              </ul>
            ))}
          </nav>
        </div>
        <div className="mt-auto pt-16 @5xl:pt-24">
          {/* Where the pool lays the name. Its shape is set once the letters are measured. */}
          <div data-word className="aspect-[5.4/1]" />
          {note && <p className="mt-6 text-sm font-medium">{note}</p>}
        </div>
      </div>
    </footer>
  );
}
