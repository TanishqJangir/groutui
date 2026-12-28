"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Fewer images than this repeat, so the ring has no gaps.
const PLACES = 12;
// Lengths are in ring radii from here on.
const ASPECT = 1.6;
const CAMERA = 3.4;
const TILT = 0.3;
// Slices across a card, enough for its edges to read as a curve.
const SLICES = 16;

// A hero with a ring of curved photos that turns below the headline. The far side fades into the page.
// It has no background of its own. Anything inside is centred at the top.
export function PhotoRing({
  images,
  speed = 1,
  className = "min-h-dvh",
  children,
}: {
  images: string[];
  speed?: number;
  className?: string;
  children?: ReactNode;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Read by the loop, so that changing it does not deal the ring again.
  const pace = useRef(speed);
  useEffect(() => {
    pace.current = speed;
  }, [speed]);

  // Joined, so that a new array with the same images changes nothing.
  const list = images.join("\n");
  useEffect(() => (list ? mountRing(canvasRef.current!, list.split("\n"), pace) : undefined), [list]);

  return (
    // The space at the foot keeps long text off the front photos on small screens. It is on the section and
    // not on the text, which would cover the ring and take its drags.
    <section className={`relative isolate w-full overflow-hidden pb-48 ${className}`}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="absolute inset-0 -z-10 size-full cursor-grab touch-pan-y active:cursor-grabbing"
      />
      <div className="flex flex-col items-center text-center">{children}</div>
    </section>
  );
}

const VERTEX = `#version 300 es
uniform float angle;
uniform vec2 card;
uniform vec2 scale;
uniform float drop;
out vec2 uv;
out float near;
void main() {
  uv = vec2(float(gl_VertexID / 2) / ${SLICES}.0, float(gl_VertexID % 2));
  float a = angle + (uv.x - 0.5) * card.x;
  float y = (0.5 - uv.y) * card.y;
  near = cos(a);
  float c = cos(${TILT}), s = sin(${TILT});
  float w = ${CAMERA} - (y * s + near * c);
  gl_Position = vec4(vec2(sin(a), y * c - near * s) * ${CAMERA} * scale + vec2(0, drop * w), 0, w);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec2 card;
uniform vec2 cover;
uniform float shown;
in vec2 uv;
in float near;
out vec4 colour;
void main() {
  // Distance to the edge of a rounded box, for smooth corners.
  float corner = card.y * 0.05;
  vec2 q = abs(uv - 0.5) * card - card * 0.5 + corner;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
  float alpha = clamp(-d / fwidth(d), 0.0, 1.0) * mix(0.1, 1.0, smoothstep(-0.5, 0.75, near)) * shown;
  colour = vec4(texture(photo, (uv - 0.5) * cover + 0.5).rgb * alpha, alpha);
}`;

function mountRing(canvas: HTMLCanvasElement, sources: string[], pace: { current: number }) {
  // Without WebGL 2 the text still stands on its own.
  const gl = canvas.getContext("webgl2", { antialias: false });
  if (!gl) return;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");

  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  gl.useProgram(program);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [angleAt, coverAt, shownAt] = ["angle", "cover", "shown"].map(at);

  const count = sources.length * Math.ceil(PLACES / sources.length);
  const step = (2 * Math.PI) / count;
  gl.uniform2f(at("card"), step * 0.8, (step * 0.8) / ASPECT);

  let stopped = false;
  let raf = 0;
  let last = 0;
  let visible = false;
  let radius = 1;
  // How far the cards have fanned out from the front, 0 to 1.
  let dealt = 0;
  let turn = 0;
  // Radians a second, left over from a throw.
  let spin = 0;
  let drag: { id: number; x: number; time: number } | null = null;

  const smooth = gl.getExtension("EXT_texture_filter_anisotropic");
  const photos = sources.map((src) => {
    const photo = { texture: null as WebGLTexture | null, cover: [1, 1], shown: 0 };
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (stopped) return;
      photo.texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, photo.texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      if (smooth) gl.texParameterf(gl.TEXTURE_2D, smooth.TEXTURE_MAX_ANISOTROPY_EXT, 4);
      // Crops like object-fit: cover.
      const shape = image.naturalWidth / image.naturalHeight / ASPECT;
      photo.cover = [Math.min(1, 1 / shape), Math.min(1, shape)];
      if (calm.matches) draw();
    };
    image.src = src;
    return photo;
  });

  function draw() {
    gl!.clear(gl!.COLOR_BUFFER_BIT);
    const fan = calm.matches ? 1 : 1 - (1 - dealt) ** 4;
    const cards = Array.from({ length: count }, (_, i) => {
      const angle = turn + (i - count / 2) * step * fan;
      return { angle, near: Math.cos(angle), photo: photos[i % photos.length] };
    });
    // Far ones first, so that near ones cover them.
    for (const { angle, photo } of cards.sort((a, b) => a.near - b.near)) {
      if (!photo.texture) continue;
      gl!.bindTexture(gl!.TEXTURE_2D, photo.texture);
      gl!.uniform1f(angleAt, angle);
      gl!.uniform2f(coverAt, photo.cover[0], photo.cover[1]);
      gl!.uniform1f(shownAt, calm.matches ? 1 : photo.shown);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, (SLICES + 1) * 2);
    }
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    if (photos.some((photo) => photo.texture)) dealt = Math.min(1, dealt + dt / 2.2);
    for (const photo of photos) if (photo.texture) photo.shown = Math.min(1, photo.shown + dt / 0.6);
    if (!drag) {
      turn += (spin + pace.current * 0.16) * dt;
      spin *= Math.exp(-dt / 0.7);
    }
    draw();
  }

  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (visible && !calm.matches) raf = requestAnimationFrame(loop);
    else draw();
  }

  function size() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    gl!.viewport(0, 0, canvas.width, canvas.height);
    // On a phone the sides of the ring run off the screen, so the front photo stays large.
    radius = Math.min(Math.max(width * 0.34, 230), height * 0.56);
    gl!.uniform2f(at("scale"), (2 * radius) / width, (2 * radius) / height);
    // The foot of the ring rests just above the bottom edge.
    gl!.uniform1f(at("drop"), (2 * (radius * 0.6 + height * 0.05)) / height - 1);
    draw();
  }

  const onDown = (e: PointerEvent) => {
    if (e.button || drag) return;
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, time: e.timeStamp };
    spin = 0;
  };
  const onMove = (e: PointerEvent) => {
    if (e.pointerId !== drag?.id) return;
    const by = (e.clientX - drag.x) / radius;
    const dt = Math.max(e.timeStamp - drag.time, 1) / 1000;
    turn += by;
    // Averaged over the last few moves, as single ones are jumpy.
    spin += (Math.max(-6, Math.min(6, by / dt)) - spin) * 0.3;
    drag.x = e.clientX;
    drag.time = e.timeStamp;
    if (calm.matches) draw();
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== drag?.id) return;
    // Held still before letting go: it stays where it is.
    if (e.timeStamp - drag.time > 90) spin = 0;
    drag = null;
  };

  canvas.addEventListener("pointerdown", onDown);
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointercancel", onUp);
  calm.addEventListener("change", play);
  const resized = new ResizeObserver(size);
  resized.observe(canvas);
  // Rests while it is off screen.
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(canvas);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    resized.disconnect();
    seen.disconnect();
    calm.removeEventListener("change", play);
    canvas.removeEventListener("pointerdown", onDown);
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerup", onUp);
    canvas.removeEventListener("pointercancel", onUp);
    for (const { texture } of photos) gl.deleteTexture(texture);
    gl.deleteProgram(program);
  };
}
