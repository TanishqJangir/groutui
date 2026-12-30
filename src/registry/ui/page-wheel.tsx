"use client";

import { useEffect, useRef, type RefObject } from "react";

// Fewer images than this repeat, so the wheel stays full.
const PLACES = 36;
// Lengths are in wheel radii from here on. Cards reach from HUB to the rim.
const HUB = 0.16;
const WIDTH = 1 - HUB;
const HEIGHT = 0.76;
const MIDDLE = (1 + HUB) / 2;
const CAMERA = 2.5;
const TILT = 0.36;
// The grid's gaps, next to the size of a card.
const GAP = 1.06;
// Slices across a card, enough for its bend to read as a curve.
const SLICES = 12;

// Rotations as quaternions, so that a card turns the shortest way from the wheel to the grid.
type Quat = [number, number, number, number];
const mul = ([a, b, c, d]: Quat, [e, f, g, h]: Quat): Quat => [
  d * e + a * h + b * g - c * f,
  d * f - a * g + b * h + c * e,
  d * g + a * f - b * e + c * h,
  d * h - a * e - b * f - c * g,
];
const EIGHTH = Math.PI / 8;
const LEAN: Quat = [Math.sin(TILT / 2), 0, 0, Math.cos(TILT / 2)];
// Turned by 45 degrees, then leaning back by 45.
const WALL = mul([-Math.sin(EIGHTH), 0, 0, Math.cos(EIGHTH)], [0, 0, Math.sin(EIGHTH), Math.cos(EIGHTH)]);

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Point = [number, number, number];

// Cards stand around an axle like the pages of a round book: edge on at the front, wide open at the sides.
// It opens from a closed book, keeps turning, and can be dragged or thrown, which bends the cards.
// With a `track`, scrolling through that element lays the cards out as a grid, tilted by 45 degrees, that covers the box.
// It has no background of its own and fills its parent, which needs a height.
export function PageWheel({
  images,
  speed = 1,
  size = 1,
  drop = 0,
  track,
  className = "",
}: {
  images: string[];
  speed?: number;
  size?: number;
  drop?: number;
  track?: RefObject<HTMLElement | null>;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // Read by the loop, so that changing it does not open the wheel again.
  const pace = useRef(speed);
  useEffect(() => {
    pace.current = speed;
  }, [speed]);

  // Joined, so that a new array with the same images changes nothing.
  const list = images.join("\n");
  useEffect(
    () => (list ? mountWheel(canvasRef.current!, list.split("\n"), pace, size, drop, track?.current) : undefined),
    [list, size, drop, track],
  );

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`block size-full cursor-grab touch-pan-y active:cursor-grabbing ${className}`}
    />
  );
}

const VERTEX = `#version 300 es
uniform vec3 place;
uniform float grow;
uniform vec4 pose;
uniform float side;
uniform float bend;
uniform float camera;
uniform vec4 view;
out vec2 uv;
void main() {
  // A hair larger than the card, for its smooth edges.
  uv = (vec2(float(gl_VertexID / 2) / ${SLICES}.0, float(gl_VertexID % 2)) - 0.5) * 1.02 + 0.5;
  float r = ${MIDDLE} + side * (uv.x - 0.5) * ${WIDTH};
  float d = bend * r * r;
  vec3 p = vec3(side * (r * cos(d) - ${MIDDLE}), (0.5 - uv.y) * ${HEIGHT}, side * r * sin(d));
  p += 2.0 * cross(pose.xyz, cross(pose.xyz, p) + pose.w * p);
  p = p * grow + place;
  float w = camera - p.z;
  gl_Position = vec4(p.xy * camera * view.xy + view.zw * w, (w - camera) * 0.2, w);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D photo;
uniform vec2 cover;
uniform float light;
in vec2 uv;
out vec4 colour;
void main() {
  // Distance to the edge of a rounded box, for smooth corners.
  vec2 card = vec2(${WIDTH}, ${HEIGHT});
  float corner = 0.03;
  vec2 q = abs(uv - 0.5) * card - card * 0.5 + corner;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - corner;
  float alpha = clamp(-d / fwidth(d), 0.0, 1.0);
  if (alpha < 0.01) discard;
  // Portraits are cropped above their middle, where faces are.
  vec2 spot = vec2((uv.x - 0.5) * cover.x + 0.5, uv.y * cover.y + (1.0 - cover.y) * 0.3);
  colour = vec4(texture(photo, spot).rgb * light * alpha, alpha);
}`;

function mountWheel(
  canvas: HTMLCanvasElement,
  sources: string[],
  speed: { current: number },
  scale: number,
  drop: number,
  track?: HTMLElement | null,
) {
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
  // Cards pass through each other on their way to the grid.
  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const [placeAt, growAt, poseAt, sideAt, bendAt, cameraAt, coverAt, lightAt, viewAt] =
    ["place", "grow", "pose", "side", "bend", "camera", "cover", "light", "view"].map(at);

  const count = sources.length * Math.ceil(PLACES / sources.length);
  const step = (2 * Math.PI) / count;

  let stopped = false;
  let raf = 0;
  let last = 0;
  let visible = false;
  let radius = 1;
  // Half the box, in radii.
  let half = [1, 1];
  // How far the cards are on their way to the grid, 0 to 1.
  let open = 0;
  // The grid: where its cells are, how large its cards are, and which card goes to which cell.
  let cells: Point[] = [];
  let grow = 1;
  let far = CAMERA;
  let seats: number[] | null = null;
  // Which half of the wheel each card is on. Its picture faces us on both.
  const sides = new Array<number>(count).fill(1);
  // How far the book has opened, 0 to 1.
  let opened = 0;
  let turn = step / 2;
  // Radians a second, left over from a throw.
  let spin = 0;
  // The speed the cards bend by, which follows the real one softly.
  let flex = 0;
  let drag: { id: number; x: number; time: number } | null = null;

  const smooth = gl.getExtension("EXT_texture_filter_anisotropic");
  const photos = sources.map((src) => {
    const photo = { texture: null as WebGLTexture | null, cover: [1, 1] };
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
      // Keeps the cards sharp where they are seen at a slant.
      if (smooth) gl.texParameterf(gl.TEXTURE_2D, smooth.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      // Crops like object-fit: cover.
      const shape = image.naturalWidth / image.naturalHeight / (WIDTH / HEIGHT);
      photo.cover = [Math.min(1, 1 / shape), Math.min(1, shape)];
      if (calm.matches) draw();
    };
    image.src = src;
    return photo;
  });

  // How far the page has scrolled through the track. The last quarter leaves time to look at the grid.
  function scrolled() {
    if (!track) return 0;
    const { top, height } = track.getBoundingClientRect();
    return clamp(-top / Math.max(1, height - canvas.clientHeight) / 0.75);
  }

  // Picks the cells that show in the box, whatever its shape, with cards just large enough to cover it.
  function layGrid() {
    seats = null;
    far = 3.5 * Math.hypot(half[0], half[1]);
    const [x, y, z, w] = WALL;
    const right: Point = [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)];
    const up: Point = [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)];
    for (grow = 0.2; ; grow *= 1.04) {
      const found: { cell: Point; out: number }[] = [];
      for (let i = -20; i <= 20; i++)
        for (let j = -20; j <= 20; j++) {
          const cell = right.map((r, n) => (r * i * WIDTH + up[n] * j * HEIGHT) * GAP * grow) as Point;
          const near = far / (far - cell[2]);
          if (near < 0) continue;
          const reach = 0.57 * grow;
          const out = Math.max((Math.abs(cell[0]) - reach) * near / half[0], (Math.abs(cell[1]) - reach) * near / half[1]);
          found.push({ cell, out });
        }
      if (found.filter(({ out }) => out < 1).length > count) continue;
      cells = found.sort((a, b) => a.out - b.out).slice(0, count).map(({ cell }) => cell);
      return;
    }
  }

  // Cards on the left go to the left of the grid, and those at the back to its top, so few of them cross.
  function seat(angles: number[]) {
    const columns = 6;
    const deal = (items: number[], x: (i: number) => number, y: (i: number) => number) => {
      const sorted = items.sort((a, b) => x(a) - x(b));
      const size = Math.ceil(count / columns);
      return Array.from({ length: columns }, (_, c) =>
        sorted.slice(c * size, (c + 1) * size).sort((a, b) => y(b) - y(a)),
      ).flat();
    };
    const order = Array.from({ length: count }, (_, i) => i);
    const from = deal([...order], (i) => Math.sin(angles[i]), (i) => -Math.cos(angles[i]));
    const to = deal([...order], (i) => cells[i][0], (i) => cells[i][1]);
    seats = [];
    from.forEach((card, i) => (seats![card] = to[i]));
  }

  function draw() {
    if (!cells.length) return;
    if (calm.matches) open = scrolled() > 0.5 ? 1 : 0;
    track?.style.setProperty("--open", open.toFixed(4));
    track?.toggleAttribute("data-open", open > 0.5);

    gl!.clear(gl!.COLOR_BUFFER_BIT | gl!.DEPTH_BUFFER_BIT);
    const fan = calm.matches ? 1 : 1 - (1 - opened) ** 4;
    const bend = Math.max(-0.35, Math.min(0.35, flex * 0.09)) * (1 - open);
    const camera = mix(CAMERA, far, open);
    gl!.uniform1f(bendAt, bend);
    gl!.uniform1f(cameraAt, camera);
    gl!.uniform4f(viewAt, 1 / half[0], 1 / half[1], 0, (0.25 / half[1] - drop * 2) * (1 - open));

    const angles = Array.from({ length: count }, (_, i) => turn + (i - (count - 1) / 2) * step * fan);
    if (open < 0.02) {
      seats = null;
      angles.forEach((angle, i) => (sides[i] = Math.sin(angle - bend * 0.35) < 0 ? -1 : 1));
    } else if (!seats) seat(angles);

    const cards = angles.map((angle, i) => {
      const reach = Math.sin(angle) * MIDDLE;
      const depth = Math.cos(angle) * MIDDLE;
      const place: Point = [reach, -depth * Math.sin(TILT), depth * Math.cos(TILT)];
      // The left half shows its cards' other side: they are turned round, so that no picture is mirrored.
      const yaw = (angle - (sides[i] * Math.PI) / 2) / 2;
      let pose = mul(LEAN, [0, Math.sin(yaw), 0, Math.cos(yaw)]);
      let size = 1;
      let t = 0;
      if (seats) {
        // The cells in the middle fill first.
        t = clamp(open * 1.4 - (seats[i] / count) * 0.4);
        t = t * t * (3 - 2 * t);
        const cell = cells[seats[i]];
        const sign = pose.reduce((sum, n, k) => sum + n * WALL[k], 0) < 0 ? -1 : 1;
        pose = pose.map((n, k) => mix(n * sign, WALL[k], t)) as Quat;
        const length = Math.hypot(...pose);
        pose = pose.map((n) => n / length) as Quat;
        for (let k = 0; k < 3; k++) place[k] = mix(place[k], cell[k], t);
        // An arc towards the viewer.
        place[2] += Math.sin(Math.PI * t) * 0.5;
        size = mix(1, grow, t);
      }
      return { i, place, pose, size, light: mix(0.72 + 0.28 * Math.abs(Math.sin(angle)), 1, t) };
    });
    // Far ones first, so that near ones cover them.
    for (const { i, place, pose, size, light } of cards.sort((a, b) => a.place[2] - b.place[2])) {
      const photo = photos[i % photos.length];
      if (!photo.texture) continue;
      gl!.bindTexture(gl!.TEXTURE_2D, photo.texture);
      gl!.uniform3f(placeAt, ...place);
      gl!.uniform1f(growAt, size);
      gl!.uniform4f(poseAt, ...pose);
      gl!.uniform1f(sideAt, sides[i]);
      gl!.uniform2f(coverAt, photo.cover[0], photo.cover[1]);
      gl!.uniform1f(lightAt, light);
      gl!.drawArrays(gl!.TRIANGLE_STRIP, 0, (SLICES + 1) * 2);
    }
  }

  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - (last || now)) / 1000);
    last = now;
    // It waits for half the pictures, or it would open with holes.
    if (opened || photos.filter((photo) => photo.texture).length * 2 >= photos.length)
      opened = Math.min(1, opened + dt / 2.4);
    if (drag) {
      // A finger that holds still sends no moves.
      if (now - drag.time > 90) spin = 0;
    } else {
      turn += (spin + speed.current * 0.16) * dt * clamp(1 - open * 6);
      spin *= Math.exp(-dt / 0.9);
    }
    flex += (spin - flex) * (1 - Math.exp(-dt / 0.12));
    // Follows the scroll softly, so that it does not jump with each notch of a mouse wheel.
    const goal = scrolled();
    open += (goal - open) * (1 - Math.exp(-dt / 0.14));
    if (Math.abs(goal - open) < 0.0005) open = goal;
    draw();
  }

  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (calm.matches) flex = 0;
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
    // The whole wheel fits and sits in the middle, whichever way the box is long.
    radius = Math.min(width * 0.41, height * 0.58 * scale);
    half = [width / 2 / radius, height / 2 / radius];
    layGrid();
    draw();
  }

  const onDown = (e: PointerEvent) => {
    if (e.button || drag || open > 0.02) return;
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
    spin += (Math.max(-7, Math.min(7, by / dt)) - spin) * 0.3;
    drag.x = e.clientX;
    drag.time = e.timeStamp;
    if (calm.matches) draw();
  };
  const onUp = (e: PointerEvent) => {
    if (e.pointerId !== drag?.id) return;
    // Held still before letting go: it stays where it is.
    if (calm.matches || e.timeStamp - drag.time > 90) spin = 0;
    drag = null;
  };

  // Without motion there is no loop, so scrolling swaps the wheel for the grid here.
  const onScroll = () => {
    if (calm.matches && visible) draw();
  };
  document.addEventListener("scroll", onScroll, { capture: true, passive: true });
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
    document.removeEventListener("scroll", onScroll, { capture: true });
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
