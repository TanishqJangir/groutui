"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

const VERTEX = `#version 300 es
out vec2 at;
void main() {
  at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0;
  gl_Position = vec4(at.x * 2.0 - 1.0, 1.0 - at.y * 2.0, 0.0, 1.0);
}`;

// The picture as three inks on paper. Cyan and magenta have slipped by what `slips` says; yellow
// is the plate that stays. Where they are out of place, each ink shows as the dots it is printed in.
const FRAGMENT = `#version 300 es
precision highp float;
in vec2 at;
out vec4 colour;
uniform sampler2D picture;
uniform sampler2D slips;
uniform vec2 box;
uniform vec2 crop;
uniform float dot_;
uniform float lod;

vec4 look(vec2 p, float level) {
  return textureLod(picture, (p / box - 0.5) * crop + 0.5, level);
}

// How much of one ink lies at p, on a dot screen turned by angle.
float ink(vec2 p, int channel, float angle, float dotted) {
  mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  vec2 cell = turn * p / dot_;
  vec2 middle = (floor(cell) + 0.5) * dot_ * turn;
  float smooth_ = 1.0 - look(p, 0.0)[channel];
  float cover = 1.0 - look(middle, lod)[channel];
  vec2 wave = cos((cell - 0.5) * 6.28318);
  float edge = 0.5 - 0.25 * (wave.x + wave.y);
  float soft = 1.6 / dot_;
  float dots = smoothstep(-soft, soft, cover * (1.0 + 2.0 * soft) - soft - edge);
  return mix(smooth_, dots, dotted);
}

void main() {
  vec2 p = at * box;
  vec4 slip = texture(slips, at);
  float far = max(length(slip.xy), length(slip.zw));
  float dotted = smoothstep(1.5, 9.0, far) * 0.85;
  vec3 inks = vec3(
    ink(p - slip.xy, 0, 0.26, dotted),
    ink(p - slip.zw, 1, 1.31, dotted),
    ink(p, 2, 0.0, dotted)
  );
  // Clear where nothing has moved, so the picture itself shows there.
  float shown = smoothstep(0.05, 0.6, far) * look(p, 0.0).a;
  colour = vec4((1.0 - inks) * shown, shown);
}`;

// The inks move on a coarse sheet of springs, this many across.
const ACROSS = 28;
// Stiffness and drag of each plate. Magenta is looser, so it comes home later.
const PLATES = [
  { pull: 1, stiffness: 70, drag: 7 },
  { pull: -0.75, stiffness: 38, drag: 5.5 },
];

function build(gl: WebGL2RenderingContext) {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if (gl.getProgramParameter(program, gl.LINK_STATUS)) return program;
  console.error("Misprint:", gl.getProgramInfoLog(program));
  return null;
}

export function Misprint({
  src,
  alt,
  slip = 22,
  reach = 90,
  dot = 5,
  className,
}: {
  src: string;
  alt: string;
  slip?: number;
  reach?: number;
  dot?: number;
  className?: string;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  // The picture that may not be read by a script, and so is shown plain.
  const [plain, setPlain] = useState<string>();

  useEffect(() => {
    const image = imageRef.current!;
    const canvas = canvasRef.current!;
    // It may have failed before React was there to hear it.
    if (image.crossOrigin !== null && image.complete && !image.naturalWidth) {
      setPlain(src);
      return;
    }
    if (plain === src || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const gl = canvas.getContext("webgl2");
    const program = gl && build(gl);
    if (!gl || !program) return;

    gl.useProgram(program);
    const at = (name: string) => gl.getUniformLocation(program, name);
    const texture = (unit: number, minify: number) => {
      const made = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, made);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, minify);
      return made;
    };
    const slips = texture(1, gl.LINEAR);
    const picture = texture(0, gl.LINEAR_MIPMAP_LINEAR);
    gl.uniform1i(at("slips"), 1);
    gl.uniform1i(at("picture"), 0);
    gl.uniform1f(at("dot_"), dot);

    let width = 0;
    let height = 0;
    let down = 0;
    // For each cell: cyan x and y, magenta x and y.
    let offset = new Float32Array();
    let speed = new Float32Array();
    let loaded = false;
    let frame = 0;
    let before = 0;
    let last: { x: number; y: number } | null = null;

    const measure = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      if (!width || !height) return;
      const density = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      gl.viewport(0, 0, canvas.width, canvas.height);
      down = Math.max(2, Math.round((ACROSS * height) / width));
      offset = new Float32Array(ACROSS * down * 4);
      speed = new Float32Array(ACROSS * down * 4);
      gl.uniform2f(at("box"), width, height);
      if (!loaded) return;
      // The same crop as object-cover.
      const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
      gl.uniform2f(at("crop"), width / (image.naturalWidth * scale), height / (image.naturalHeight * scale));
      gl.uniform1f(at("lod"), Math.max(0, Math.log2(dot / scale)));
    };

    const load = () => {
      try {
        gl.activeTexture(gl.TEXTURE0);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        gl.generateMipmap(gl.TEXTURE_2D);
        loaded = true;
        measure();
      } catch {
        // A picture the browser will not let a script read stays plain.
      }
    };

    const draw = (now: number) => {
      const step = Math.min((now - before) / 1000, 1 / 30);
      before = now;
      let most = 0;
      for (let i = 0; i < offset.length; i++) {
        const { stiffness, drag } = PLATES[(i >> 1) & 1];
        speed[i] += (-stiffness * offset[i] - drag * speed[i]) * step;
        offset[i] += speed[i] * step;
        most = Math.max(most, Math.abs(offset[i]), Math.abs(speed[i]) / 10);
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (most < 0.05) {
        offset.fill(0);
        speed.fill(0);
        frame = 0;
        return;
      }
      gl.activeTexture(gl.TEXTURE1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, ACROSS, down, 0, gl.RGBA, gl.FLOAT, offset);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      frame = requestAnimationFrame(draw);
    };

    const drag = (event: PointerEvent) => {
      const bounds = canvas.getBoundingClientRect();
      // The box may be drawn at another size than it is laid out at.
      const x = ((event.clientX - bounds.left) / bounds.width) * width;
      const y = ((event.clientY - bounds.top) / bounds.height) * height;
      const from = last;
      last = { x, y };
      if (!from || !loaded) return;
      const move = [x - from.x, y - from.y];
      for (let i = 0; i < offset.length; i += 4) {
        const cell = i / 4;
        const dx = ((cell % ACROSS) + 0.5) * (width / ACROSS) - x;
        const dy = (Math.floor(cell / ACROSS) + 0.5) * (height / down) - y;
        const near = Math.exp((-2 * (dx * dx + dy * dy)) / (reach * reach));
        if (near < 0.01) continue;
        PLATES.forEach(({ pull }, plate) => {
          const j = i + plate * 2;
          const px = offset[j] + move[0] * near * pull;
          const py = offset[j + 1] + move[1] * near * pull;
          // Ink gives easily at first and hardly at all near the limit.
          const hold = 1 / Math.max(1, Math.hypot(px, py) / (slip * near + Math.hypot(offset[j], offset[j + 1]) * (1 - near)));
          offset[j] = px * hold;
          offset[j + 1] = py * hold;
        });
      }
      if (!frame) {
        before = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    const leave = () => {
      last = null;
    };

    const box = canvas.parentElement!;
    const resize = new ResizeObserver(measure);
    resize.observe(canvas);
    image.addEventListener("load", load);
    if (image.complete) load();
    box.addEventListener("pointermove", drag);
    box.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      image.removeEventListener("load", load);
      box.removeEventListener("pointermove", drag);
      box.removeEventListener("pointerleave", leave);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.deleteTexture(picture);
      gl.deleteTexture(slips);
      gl.deleteProgram(program);
    };
  }, [src, plain, slip, reach, dot]);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element -- plain img keeps it framework-free */}
      <img
        key={plain === src ? "plain" : "inked"}
        ref={imageRef}
        src={src}
        alt={alt}
        crossOrigin={plain === src ? undefined : "anonymous"}
        onError={() => setPlain(src)}
        className="absolute inset-0 size-full object-cover"
      />
      <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
    </div>
  );
}
