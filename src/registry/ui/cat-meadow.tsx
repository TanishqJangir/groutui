"use client";

import { useEffect, useRef, type ReactNode } from "react";

const { abs, cos, exp, hypot, max, min, random, sin, sqrt } = Math;
const SRC = "/demo/cat-meadow/";

// The meadow was painted 1710 by 920. A unit is one pixel of that painting, and all positions below are places in it.
const W = 1710;
const H = 920;
const NARROW = 640; // the fewest units a tall box shows across: the cat, with a little grass at both sides
const CAT = { x: 550, y: 455, width: 590, height: 335 };

// A ginger cat fast asleep under a tree. The grass sways, and bends where the cursor brushes through it.
// Anything inside sits on top.
export function CatMeadow({ className = "h-96", children }: { className?: string; children?: ReactNode }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => mountMeadow(canvasRef.current!), []);

  return (
    <div className={`relative isolate w-full overflow-hidden bg-[#3b5e2b] ${className}`}>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A ginger and white cat fast asleep on its back in a sunny meadow"
        className="pointer-events-none absolute inset-0 -z-10 size-full"
      />
      {children}
    </div>
  );
}

// Shared by all three programs: from a place in the painting to the screen, the wind, and what the cursor did to the grass.
const COMMON = `#version 300 es
precision highp float;
uniform vec4 view; // left, top, width, height
uniform float time;
uniform sampler2D brushed;
vec4 place(vec2 p) { vec2 q = (p - view.xy) / view.zw; return vec4(q.x * 2. - 1., 1. - q.y * 2., 0, 1); }
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f *= f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y);
}
float gust(vec2 p) { return noise(vec2(p.x * .0032 - time * .42, p.y * .006 + time * .05)); }
vec3 dusk(float y) { return mix(vec3(1), vec3(.36, .52, .56), smoothstep(20., -300., y)); } // above the painting
vec2 brush(vec2 p) { return textureLod(brushed, (p - view.xy) / view.zw, 0.).xy; }
`;

const GROUND_VERTEX = `${COMMON}
in vec2 corner;
out vec2 at;
void main() { at = view.xy + corner * view.zw; gl_Position = place(at); }`;

const GROUND = `${COMMON}
uniform sampler2D ground;
in vec2 at;
out vec4 colour;
float stone(vec2 c, vec2 r) { return smoothstep(.95, 1.35, length((at - c) / r)); }
void main() {
  // The stones stay put, the grass leans.
  float loose = stone(vec2(115, 745), vec2(135, 68)) * stone(vec2(310, 785), vec2(68, 28)) * stone(vec2(548, 211), vec2(42, 14))
    * stone(vec2(1575, 297), vec2(80, 33)) * stone(vec2(1447, 472), vec2(28, 18));
  float wind = gust(at), near = .5 + .5 * clamp(at.y / 920., 0., 1.);
  vec2 lean = vec2((wind * 5. - 1.5) * sin(at.x * .021 + at.y * .047 - time * 1.7 + noise(at * .012) * 6.), 0) * near;
  lean += brush(at) * vec2(9, 5) * near;
  // The blurred flowers in the corner nod on their stems.
  float flower = smoothstep(1385., 1450., at.x) * smoothstep(905., 760., at.y) * smoothstep(610., 660., at.y);
  lean = mix(lean, vec2(9. * sin(time * .9 - at.x * .006) + 7. * wind, 3. * sin(time * 1.3 + at.x * .01)) + brush(at) * 22., flower);
  vec2 p = at - lean * loose;
  colour = texture(ground, p / vec2(${W}, ${H})); // above its top edge the painting is mirrored, and gets dark
  colour.rgb *= dusk(at.y);
  colour.rgb *= .93 + .14 * noise(at * .0045 + vec2(time * .07, time * .03)) + .05 * smoothstep(.55, .9, wind);
}`;

const BLADE_VERTEX = `${COMMON}
uniform sampler2D ground;
in vec2 corner; // side, and how far up the blade
in vec4 blade; // where it grows, its height, its lean
in float shade;
out vec4 tint;
void main() {
  float up = corner.y, tall = blade.z;
  vec2 push = brush(blade.xy);
  float bend = blade.w + (gust(blade.xy) - .35) * .5 + .1 * sin(time * 2.1 + blade.x * .05 + shade * 9.) + push.x * 1.1;
  bend = clamp(bend, -1.5, 1.5);
  vec2 p = blade.xy + vec2(bend * tall * up * up, -tall * up * (1. - .22 * bend * bend * up) + push.y * tall * .3 * up);
  p.x += corner.x * (1. - .9 * up * up) * (.7 + tall * .045);
  vec3 grass = textureLod(ground, (blade.xy - vec2(0, tall * .4)) / vec2(${W}, ${H}), 3.).rgb;
  grass *= mix(.8, 1.12 + .22 * shade, up) * (1. - .1 * corner.x) * dusk(blade.y);
  tint = vec4(grass, 1) * smoothstep(0., .45, up); // it grows out of the painted grass
  gl_Position = place(p);
}`;

const BLADE = `#version 300 es
precision highp float;
in vec4 tint;
out vec4 colour;
void main() { colour = tint; }`;

// One cut-out on a fine net, so that it can bend. Part: 0 loose, 1 the branch, 2 the cat, 3 its tail.
const PIECE_VERTEX = `${COMMON}
in vec2 corner;
uniform vec4 source; // on the sheet
uniform vec4 spot; // the middle, and the size
uniform float turn;
uniform int part;
uniform vec3 life; // breath, twitch of the ear, sway of the raised paw
out vec2 uv;
void main() {
  uv = (source.xy + 1. + corner * (source.zw - 2.)) / vec2(1180, 715);
  vec2 q = (corner - .5) * spot.zw;
  float c = cos(turn), s = sin(turn);
  vec2 p = spot.xy + vec2(q.x * c - q.y * s, q.x * s + q.y * c);
  if (part == 1) {
    vec2 own = corner * source.zw;
    float out_ = smoothstep(150., 770., own.x) + .5 * smoothstep(150., 260., own.x) * smoothstep(60., 200., own.y);
    float g = gust(vec2(own.x, 0));
    p.y += out_ * (g * 13. - 5. + 3. * sin(time * 1.15 - own.x * .004));
    p += out_ * (.4 + g) * vec2(1.6 * sin(time * 2.3 + own.y * .05 + own.x * .02), 1.8 * sin(time * 2.9 + own.x * .045));
  } else if (part == 2) {
    vec2 off = p - vec2(835, 605), n = vec2(.54, -.84);
    float along = dot(off, vec2(.84, .54)), high = dot(off, n);
    vec2 d = n * life.x * 6. * exp(-along * along / 12100.) * smoothstep(-70., 60., high);
    d.y -= life.x * 1.8 * smoothstep(760., 690., p.x) * smoothstep(592., 560., p.y);
    d += vec2(3, -6) * life.y * smoothstep(652., 612., p.x) * smoothstep(585., 565., p.y);
    d += vec2(6, 1) * life.z * smoothstep(545., 480., p.y) * smoothstep(745., 768., p.x);
    p += d;
  } else if (part == 3) {
    float t = clamp((p.x - 935.) / 185., 0., 1.);
    p += t * t * vec2(-3. * sin(time * .8), 5. + 11. * sin(time * .8 - t * 1.8) + 3. * sin(time * 1.9 - t * 3.));
  }
  gl_Position = place(p);
}`;

const PIECE = `#version 300 es
precision highp float;
uniform sampler2D sheet;
uniform float alpha;
uniform float shadow;
in vec2 uv;
out vec4 colour;
void main() {
  colour = texture(sheet, uv) * alpha;
  colour.rgb = mix(colour.rgb, vec3(.08, .2, .08) * colour.a, shadow);
}`;

// Loose leaves and butterflies: where the painting has them, and their place on the sheet.
const LEAVES = [[150, 232, 0], [258, 321, 1], [96, 371, 2], [139, 458, 3]];
const BUTTERFLIES = [[512, 411, 4], [1140, 485, 5]];
const MORE_LEAVES = 6;
const NET = [48, 26];
const FIELD = [48, 28]; // the grid of springs under the cursor

type Leaf = { x: number; y: number; ground: number; kind: number; turn: number; phase: number; age: number; gone: number };

async function load(name: string) {
  const picture = new Image();
  picture.src = `${SRC}${name}.webp`;
  await picture.decode();
  return picture;
}

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram();
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.bindAttribLocation(program, 0, "corner"); // the same in all, so that they can share shapes
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) || gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s)).join("\n"));
  const names = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    at: (name: string) => {
      if (!names.has(name)) names.set(name, gl.getUniformLocation(program, name));
      return names.get(name)!;
    },
  };
}

// Tufts all over the painted meadow, taller towards the front, but none on the cat, the stones or the blurred flowers.
function growGrass(sheet: HTMLImageElement) {
  const copy = document.createElement("canvas");
  copy.width = CAT.width * 2;
  copy.height = CAT.height;
  const ctx = copy.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(sheet, 0, 0);
  const { data } = ctx.getImageData(0, 0, copy.width, copy.height);
  const taken = (x: number, y: number) => {
    const [cx, cy] = [(x - CAT.x) | 0, (y - CAT.y) | 0];
    if (cx >= 0 && cy >= 0 && cx < CAT.width && cy < CAT.height) {
      const i = (cy * copy.width + cx) * 4 + 3;
      if (data[i] > 20 || data[i + CAT.width * 4] > 20) return true;
    }
    const stone = (sx: number, sy: number, rx: number, ry: number) => hypot((x - sx) / rx, (y - sy) / ry) < 1;
    return (
      stone(115, 745, 135, 72) || stone(310, 785, 70, 30) || stone(548, 211, 45, 18) || stone(1575, 297, 82, 36) || stone(1447, 472, 50, 22) || (x > 1385 && y > 630)
    );
  };
  const grass: number[] = [];
  for (let i = 0; i < 620; i++) {
    const depth = random() ** 0.8;
    const y = -460 + 1430 * depth;
    const x = random() * W;
    const tall = 9 + 34 * max(0, y / H) ** 1.6;
    for (let n = 4 + random() * 4; n > 0; n--) {
      const bx = x + (random() - 0.5) * tall * 1.1;
      const by = y + (random() - 0.5) * tall * 0.25;
      const height = tall * (0.6 + random() * 0.7);
      if (!taken(bx, by) && !taken(bx, by - height * 0.55)) grass.push(bx, by, height, (random() - 0.5) * 0.9 + ((bx - x) / tall) * 0.5, random());
    }
  }
  return new Float32Array(grass);
}

function mountMeadow(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return; // the plain green stays
  const box = canvas.parentElement!;
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  const [across, down] = FIELD;
  const field = new Float32Array(across * down * 2);
  const speed = new Float32Array(across * down * 2);
  let view = { x: 0, y: 0, width: W, height: H };
  let clock = 0,
    last = 0,
    raf = 0,
    visible = false,
    stopped = false,
    stirred = true;
  let pointer: { x: number; y: number } | null = null;
  let leaves: Leaf[] = [];
  let paint: (() => void) | undefined;

  function dropLeaf(leaf: Leaf) {
    const x = 120 + random() * 620;
    Object.assign(leaf, { x: x + view.x, y: view.y + 50 + random() * 50, kind: (random() * 4) | 0, turn: random() * 6.3, age: 0, gone: 0 });
    leaf.ground = max(leaf.y + 120, view.y + view.height * (0.3 + random() * 0.65));
  }
  function scatter() {
    leaves = Array.from({ length: LEAVES.length + MORE_LEAVES }, (_, i) => {
      const leaf: Leaf = { x: 0, y: 0, ground: 0, kind: 0, turn: 0, phase: random() * 6.3, age: 9, gone: 0 };
      dropLeaf(leaf);
      if (i < LEAVES.length) {
        const [x, y, kind] = LEAVES[i];
        Object.assign(leaf, { x: x + view.x, y: y + view.y, kind, turn: 0, age: 9 });
        leaf.ground = max(leaf.ground, leaf.y + 90);
      } else leaf.age = -random() * 16; // it still has to fall
      return leaf;
    });
  }

  function step(dt: number) {
    clock += dt;
    for (const leaf of leaves) {
      leaf.age += dt;
      if (leaf.age < 0) continue;
      if (leaf.y < leaf.ground) {
        const swing = clock * 1.4 + leaf.phase;
        leaf.x += (20 + 34 * cos(swing)) * dt;
        leaf.y += (30 + 16 * sin(swing * 2)) * dt * min(1, leaf.age);
        leaf.turn += (0.35 + 0.7 * sin(swing)) * dt;
      } else if ((leaf.gone += dt) > 5) {
        dropLeaf(leaf);
        leaf.age = -random() * 6;
      }
    }
    if (!stirred) return;
    // Every spot of grass is a spring: pushed by the cursor, it swings back and settles.
    let most = 0;
    for (let i = 0; i < field.length; i++) {
      speed[i] = (speed[i] - field[i] * 70 * dt) * exp(-4.5 * dt);
      field[i] = max(-1.4, min(1.4, field[i] + speed[i] * dt));
      most = max(most, abs(field[i]), abs(speed[i]) * 0.1);
    }
    if (most < 0.002) {
      field.fill(0);
      speed.fill(0);
    }
    stirred = most > 0;
  }

  function brush(event: PointerEvent) {
    if (calm.matches) return;
    const area = canvas.getBoundingClientRect();
    const now = { x: ((event.clientX - area.left) / area.width) * view.width, y: ((event.clientY - area.top) / area.height) * view.height };
    const from = pointer;
    pointer = now;
    if (!from) return;
    const [dx, dy] = [now.x - from.x, now.y - from.y];
    if (hypot(dx, dy) > 400) return;
    for (let i = 0; i < across * down; i++) {
      const x = (((i % across) + 0.5) / across) * view.width,
        y = ((((i / across) | 0) + 0.5) / down) * view.height;
      // how far this spot is from the way the cursor came
      const t = max(0, min(1, ((x - from.x) * dx + (y - from.y) * dy) / (dx * dx + dy * dy || 1)));
      const near = exp(-((x - from.x - dx * t) ** 2 + (y - from.y - dy * t) ** 2) / 3600);
      speed[i * 2] += dx * near * 0.16;
      speed[i * 2 + 1] += dy * near * 0.1;
    }
    stirred = true;
  }
  const leave = () => (pointer = null);

  function draw() {
    if (paint && canvas.width && !gl!.isContextLost()) paint();
  }
  function loop(now: number) {
    raf = requestAnimationFrame(loop);
    if (last) step(min(0.04, (now - last) / 1000));
    last = now;
    draw();
  }
  function play() {
    cancelAnimationFrame(raf);
    last = 0;
    if (paint && visible && !calm.matches) raf = requestAnimationFrame(loop);
    else draw();
  }
  function size() {
    const { clientWidth: width, clientHeight: height } = canvas;
    if (!width || !height) return;
    // shortcut: caps the pixels so an integrated GPU keeps up; raise it if the painting itself gets larger.
    const ratio = min(devicePixelRatio || 1, 2, sqrt(3600000 / (width * height)));
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    const unit = max(width / W, min(height / H, width / NARROW));
    const [wide, high] = [width / unit, height / unit];
    // A tall box gets more grass on top. A low one is cut at both ends, but never through the cat.
    const top = high > H ? H - high : max((H - high) * 0.2, 790 - high);
    const before = view;
    view = { x: max(0, min(W - wide, 850 - wide / 2)), y: top, width: wide, height: high };
    if (!leaves.length) scatter();
    else for (const leaf of leaves) Object.assign(leaf, { x: leaf.x + view.x - before.x, y: leaf.y + view.y - before.y, ground: leaf.ground + view.y - before.y });
    draw();
  }

  function prepare(ground: HTMLImageElement, sheet: HTMLImageElement) {
    const g = gl!;
    const land = compile(g, GROUND_VERTEX, GROUND);
    const grass = compile(g, BLADE_VERTEX, BLADE);
    const piece = compile(g, PIECE_VERTEX, PIECE);

    function texture(unit: number, picture?: HTMLImageElement) {
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, g.createTexture());
      const wrap = unit === 0 ? g.MIRRORED_REPEAT : g.CLAMP_TO_EDGE;
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, unit === 0 ? g.LINEAR_MIPMAP_LINEAR : g.LINEAR);
      g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR);
      if (!picture) return;
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, picture);
      if (unit === 0) g.generateMipmap(g.TEXTURE_2D);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    }
    texture(0, ground);
    texture(1, sheet);
    texture(2);

    function attribute(program: WebGLProgram, name: string, count: number, stride = 0, offset = 0, each = 0) {
      const at = g.getAttribLocation(program, name);
      g.enableVertexAttribArray(at);
      g.vertexAttribPointer(at, count, g.FLOAT, false, stride, offset);
      g.vertexAttribDivisor(at, each);
    }
    function fill(data: Float32Array) {
      g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
      g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
    }
    const square = g.createVertexArray();
    g.bindVertexArray(square);
    fill(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]));
    attribute(land.program, "corner", 2);

    const grassShape = g.createVertexArray();
    g.bindVertexArray(grassShape);
    fill(new Float32Array([0, 0.3, 0.6, 0.82, 1].flatMap((up) => [-1, up, 1, up])));
    attribute(grass.program, "corner", 2);
    const blades = growGrass(sheet);
    fill(blades);
    attribute(grass.program, "blade", 4, 20, 0, 1);
    attribute(grass.program, "shade", 1, 20, 16, 1);

    const net = g.createVertexArray();
    g.bindVertexArray(net);
    const [columns, rows] = NET;
    const corners: number[] = [];
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < columns; x++)
        for (const [i, j] of [[0, 0], [1, 0], [0, 1], [0, 1], [1, 0], [1, 1]]) corners.push((x + i) / columns, (y + j) / rows);
    fill(new Float32Array(corners));
    attribute(piece.program, "corner", 2);

    for (const { program, at } of [land, grass, piece]) {
      g.useProgram(program);
      g.uniform1i(at("ground"), 0);
      g.uniform1i(at("sheet"), 1);
      g.uniform1i(at("brushed"), 2);
    }
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

    function put(source: number[], spot: number[], { turn = 0, part = 0, alpha = 1, shadow = 0 } = {}) {
      g.uniform4fv(piece.at("source"), source);
      g.uniform4fv(piece.at("spot"), spot);
      g.uniform1f(piece.at("turn"), turn);
      g.uniform1i(piece.at("part"), part);
      g.uniform1f(piece.at("alpha"), alpha);
      g.uniform1f(piece.at("shadow"), shadow);
      g.bindVertexArray(part ? net : square);
      if (part) g.drawArrays(g.TRIANGLES, 0, corners.length / 2);
      else g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
    }
    const small = (kind: number) => (kind === 6 ? [790, 399, 64, 64] : [790 + kind * 64, 335, 64, 64]);

    paint = () => {
      const t = clock;
      g.viewport(0, 0, canvas.width, canvas.height);
      g.activeTexture(g.TEXTURE2);
      g.texImage2D(g.TEXTURE_2D, 0, g.RG16F, across, down, 0, g.RG, g.FLOAT, field);
      for (const { program, at } of [land, grass, piece]) {
        g.useProgram(program);
        g.uniform4f(at("view"), view.x, view.y, view.width, view.height);
        g.uniform1f(at("time"), t);
      }
      g.useProgram(land.program);
      g.bindVertexArray(square);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);

      g.useProgram(piece.program);
      const breath = (0.5 - 0.5 * cos(t * 1.7)) ** 1.3;
      const twitch = max(0, sin(t * 0.55)) ** 60 * sin(t * 22);
      g.uniform3f(piece.at("life"), breath, twitch, sin(t * 0.85) + 0.3 * sin(t * 2.3));
      const cat = [CAT.x + CAT.width / 2, CAT.y + CAT.height / 2, CAT.width, CAT.height];
      const tail = [590, 0, 590, 335];
      put(tail, [cat[0] + 2, cat[1] + 7, cat[2], cat[3]], { part: 3, alpha: 0.45, shadow: 1 });
      put(tail, cat, { part: 3 });
      put([0, 0, 590, 335], cat, { part: 2 });

      g.useProgram(grass.program);
      g.bindVertexArray(grassShape);
      g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 10, blades.length / 5);

      g.useProgram(piece.program);
      for (let i = 0; i < 3; i++) {
        const way = (t / 5.4 + i / 3 + 0.2) % 1;
        const large = 12 + 26 * way;
        put(small(6), [704 + 34 * way + 7 * sin(way * 7 + i), 496 - 92 * way, large, large], { alpha: min(1, way * 6, (1 - way) * 2.5) * 0.95, turn: 0.25 * sin(way * 6 + i) });
      }
      for (const leaf of leaves) {
        if (leaf.age < 0) continue;
        const flat = leaf.y < leaf.ground && leaf.age !== 9 ? 0.6 + 0.4 * cos(t * 1.6 + leaf.phase) : 1; // it shows its edge as it tumbles
        put(small(leaf.kind), [leaf.x, leaf.y, 64, 64 * flat], { turn: leaf.turn, alpha: min(1, leaf.age * 1.5, 5 - leaf.gone) });
      }
      BUTTERFLIES.forEach(([x, y, kind], i) => {
        const s = t * 0.8 + i * 2.6;
        const roam = min(1, t / 4); // it starts where the painting has it
        const dx = 95 * (sin(s * 0.62) - sin(i * 1.61)) + 32 * sin(t * 1.5);
        const dy = 46 * (sin(s * 0.91) - sin(i * 2.37)) + 7 * sin(t * 5.3);
        const flap = t ? 0.3 + 0.7 * abs(cos(t * (7.5 + i))) : 1;
        put(small(kind), [x + dx * roam, y + dy * roam, 64 * flap, 64], { turn: roam * 0.35 * cos(s * 0.62) });
      });
      const reach = max(560, min(790, view.width * 0.44)); // it leaves the middle free
      const thick = (reach * 392) / 790;
      put([0, 335, 790, 380], [view.x + reach / 2, view.y + thick / 2 - 12, reach, thick], { part: 1 });
    };
  }

  // After the browser takes the graphics away and gives them back, everything is built again.
  let pictures: [HTMLImageElement, HTMLImageElement] | undefined;
  function begin() {
    if (stopped || !pictures) return;
    prepare(...pictures);
    play();
  }
  function lost(event: Event) {
    event.preventDefault();
    paint = undefined;
    cancelAnimationFrame(raf);
  }
  Promise.all([load("ground"), load("cutouts")]).then(
    (both) => {
      if (stopped) return;
      pictures = both;
      begin();
      canvas.animate({ opacity: [0, 1] }, 400);
    },
    () => {}, // a picture is missing: the plain green stays
  );

  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", begin);
  box.addEventListener("pointermove", brush);
  box.addEventListener("pointerleave", leave);
  calm.addEventListener("change", play);
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    play();
  });
  seen.observe(canvas);
  const resized = new ResizeObserver(size);
  resized.observe(canvas);

  return () => {
    stopped = true;
    cancelAnimationFrame(raf);
    canvas.removeEventListener("webglcontextlost", lost);
    canvas.removeEventListener("webglcontextrestored", begin);
    box.removeEventListener("pointermove", brush);
    box.removeEventListener("pointerleave", leave);
    calm.removeEventListener("change", play);
    seen.disconnect();
    resized.disconnect();
  };
}
