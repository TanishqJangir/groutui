"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Glowing ribbons that sway under a wide, pale sky of peach and lilac, with light running along their edges.
// Anything inside sits on top.
export function PearlRibbon({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  useEffect(() => mountRibbons(sceneRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#f8f0f0] ${className}`}>
      <div aria-hidden="true" className="@container-size pointer-events-none absolute inset-0 -z-10">
        {/* Held by its bottom right corner, where the ribbons meet, so a narrow box crops only the empty left. In a tall,
            narrow one it runs past the bottom edge, which keeps the ribbons lower than the content. */}
        <div ref={sceneRef} className="relative h-full [@container(max-aspect-ratio:0.62)]:h-[118%]">
          {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
          <img src="/demo/pearl-ribbon/ribbon.webp" alt="" className="size-full max-w-none object-cover object-right-bottom" />
        </div>
      </div>
      {children}
    </div>
  );
}

const VERT = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
uniform sampler2D uPicture;
uniform vec2 uPage; // in canvas pixels
uniform float uTime; // in seconds
out vec4 colour;

void main() {
  // The same crop as the picture below: it covers the box and is held by the bottom right corner.
  vec2 at = vec2(gl_FragCoord.x, uPage.y - gl_FragCoord.y) / uPage;
  vec2 picture = vec2(textureSize(uPicture, 0));
  vec2 share = uPage / picture / max(uPage.x / picture.x, uPage.y / picture.y);
  vec2 uv = 1. - share * (1. - at);

  // It all starts from the still picture, so nothing jumps when the canvas takes over.
  float ease = smoothstep(0., 4., uTime);

  // The ribbons sway up and down, and the tall arc on the right from side to side. The open space stays still.
  float low = smoothstep(.42, .8, uv.y);
  vec2 p = uv + ease * vec2(
    (1. - low) * smoothstep(.72, 1., uv.x) * .008 * sin(uv.y * 5. + uTime * .5),
    low * (.02 * sin(uv.x * 5. - uTime * .6) + .01 * sin(uv.x * 9. + uTime * .43 + 1.)));
  vec3 c = textureLod(uPicture, p, 0.).rgb;

  // A light runs along the ribbons. It lifts the picture's own glow away from its blur, so the edges shine and the
  // peach and blue beside them deepen, while the plain space has nothing to lift.
  vec3 blur = textureLod(uPicture, p, 6.).rgb;
  float run = pow(.5 + .5 * cos(6.2831853 * ((uv.x + .6 * (1. - uv.y)) * .8 - uTime / 9.)), 4.);
  c += ease * 1.1 * run * max(low, smoothstep(.72, .85, uv.x)) * (c - blur);

  // The soft colours wander, but the sharp lines stay where they are.
  vec2 q = p + .08 * vec2(sin(uTime * .31 + uv.y * 3.), cos(uTime * .26 + uv.x * 3.));
  c += ease * 1.2 * (textureLod(uPicture, q, 6.).rgb - blur);

  // A little noise, finer than one step of colour, so that the soft gradients show no bands.
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  colour = vec4(c, 1);
}`;

// Draws the moving version on a canvas over the picture. If anything stops that, the still picture stays in view.
function mountRibbons(scene: HTMLDivElement) {
  const picture = scene.querySelector("img")!;
  // Made here, not in the markup: a context that was given back cannot be used again.
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let gl: WebGL2RenderingContext | null = null,
    page: WebGLUniformLocation | null = null,
    clock: WebGLUniformLocation | null = null,
    time = 0,
    last = 0,
    raf = 0,
    visible = false,
    stopped = false;

  function draw() {
    if (!gl || !canvas.width || !canvas.height) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(page, canvas.width, canvas.height);
    gl.uniform1f(clock, time);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (last) time += Math.min(0.1, (now - last) / 1000);
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    canvas.hidden = calm.matches;
    if (gl && visible && !calm.matches) raf = requestAnimationFrame(loop);
  }
  function size() {
    const W = scene.clientWidth,
      H = scene.clientHeight;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it with a picture larger than 1671 by 941.
    const ratio = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4000000 / Math.max(1, W * H)));
    canvas.width = Math.round(W * ratio);
    canvas.height = Math.round(H * ratio);
    draw();
  }
  function start() {
    if (stopped) return;
    const context = canvas.getContext("webgl2", { alpha: false, antialias: false });
    if (!context) return;
    const program = context.createProgram();
    for (const [type, code] of [
      [context.VERTEX_SHADER, VERT],
      [context.FRAGMENT_SHADER, FRAG],
    ] as const) {
      const shader = context.createShader(type)!;
      context.shaderSource(shader, code);
      context.compileShader(shader);
      context.attachShader(program, shader);
    }
    context.linkProgram(program);
    if (!context.getProgramParameter(program, context.LINK_STATUS)) return;
    context.useProgram(program);
    context.bindTexture(context.TEXTURE_2D, context.createTexture());
    // Throws when the picture comes from another site that does not allow this.
    context.texImage2D(context.TEXTURE_2D, 0, context.RGBA, context.RGBA, context.UNSIGNED_BYTE, picture);
    context.generateMipmap(context.TEXTURE_2D);
    // Smooth between the blurred copies too, or the soft colours come out as blocks.
    context.texParameteri(context.TEXTURE_2D, context.TEXTURE_MIN_FILTER, context.LINEAR_MIPMAP_LINEAR);
    for (const side of [context.TEXTURE_WRAP_S, context.TEXTURE_WRAP_T])
      context.texParameteri(context.TEXTURE_2D, side, context.CLAMP_TO_EDGE);
    page = context.getUniformLocation(program, "uPage");
    clock = context.getUniformLocation(program, "uTime");
    gl = context;
    size();
    scene.append(canvas);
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
      canvas.remove();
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
  picture.decode().then(start).catch(() => {});

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    events.abort();
    seen.disconnect();
    resized.disconnect();
    // Browsers allow only a few contexts at once: hand this one back.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    canvas.remove();
  };
}
