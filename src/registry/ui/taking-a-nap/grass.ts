// The moving grass, drawn by the graphics card on a canvas of its own. Each tuft bends in a curve from its root, in the wind and
// where the cursor brushes through. There the short grass painted on the ground bends too: blades are cut out of the painting
// right where they stand, so that they cannot be seen until the cursor pushes them over.
const { abs, exp, hypot, max, min } = Math

export type Tuft = { x: number; y: number; h: number; index: number; slant: number; phase: number }

const GRID = [104, 52] // springs under the cursor
const REACH = 100 // how far to each side of the cursor the grass gives way, in units of the scene

const SHARED = `#version 300 es
precision highp float;
uniform vec2 size;
uniform float time;
uniform sampler2D pushed;
in vec2 corner; // side, and how far up
in vec4 root; // place, height, lean
in vec3 own;
float push() { return textureLod(pushed, root.xy / size, 0.).x * (.7 + .6 * fract(own.x * 7.31 + root.x * .137)); } // no two neighbours answer alike
vec4 place(vec2 at) { return vec4(at.x / size.x * 2. - 1., 1. - at.y / size.y * 2., 0, 1); }
`

// own: a random number
const CUT_VERTEX = `${SHARED}
out vec2 uv;
out float light, seen;
void main() {
  float up = corner.y, bend = clamp(push() * 1.15, -1.75, 1.75);
  seen = smoothstep(.03, .22, abs(bend)) * smoothstep(0., .3, up);
  bend += abs(bend) < .001 ? .002 : 0.;
  float wide = corner.x * (1.1 + root.z * .055) * (1. - .85 * up * up), aside = root.w * root.z * up * up;
  uv = (root.xy + vec2(aside + wide, -root.z * up)) / size;
  // An arc: the root stays upright, the tip leans most, and the blade keeps its length.
  float turn = bend * up;
  vec2 at = root.xy + root.z * vec2(1. - cos(turn), -sin(turn)) / bend + (aside + wide) * vec2(cos(turn), sin(turn));
  light = 1. + (.3 * (own.x - .35) + .16) * min(abs(bend), 1.) * up;
  gl_Position = abs(bend) < .03 ? vec4(2, 2, 0, 1) : place(at);
}`
const CUT = `#version 300 es
precision highp float;
uniform sampler2D ground;
in vec2 uv;
in float light, seen;
out vec4 colour;
void main() { colour = vec4(texture(ground, uv).rgb * light, 1) * seen; }`

// own: its phase, its picture, how solid it is
const TUFT_VERTEX = `${SHARED}
out vec3 uv;
out float solid;
void main() {
  vec2 p = root.xy;
  float gust = pow(.5 + .5 * sin(2. * time - p.x * .0076 - p.y * .004), 4.);
  float wind = .25 + .3 * sin(3. * time - .0125 * p.x + .0084 * p.y + own.x * .4) + .49 * gust + .085 * sin(time * 6. - p.x * .021 + own.x);
  float over = push() * 1.35, bend = wind + root.w;
  float tall = root.z / (1. + .23 * bend * bend + .3 * over * over);
  float up = mix(-.17, 1.27, corner.y);
  uv = vec3(corner.x * .5 + .5, 1. - corner.y, own.y);
  solid = min(1., own.z + .25 * abs(over));
  gl_Position = place(p + vec2(corner.x * .59 * root.z + (bend * up + over * up * abs(up) * .85) * tall, -up * tall));
}`
const TUFT = `#version 300 es
precision highp float;
uniform highp sampler2DArray pictures;
in vec3 uv;
in float solid;
out vec4 colour;
void main() { colour = texture(pictures, uv) * solid; }`

function compile(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
  const program = gl.createProgram()
  for (const [type, code] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost())
    throw new Error(gl.getProgramInfoLog(program) || 'The grass did not compile')
  return program
}

export function createGrass() {
  const canvas = document.createElement('canvas')
  const gl = canvas.getContext('webgl2', { antialias: false })
  const [across, down] = GRID
  const push = new Float32Array(across * down)
  const speed = new Float32Array(across * down)
  const size = { width: 1, height: 1 }
  let awake = false
  // What grows, kept for when the browser takes the graphics away and gives them back.
  let planted: { ground: HTMLCanvasElement; pictures: HTMLCanvasElement[]; tufts: Float32Array; cuts: Float32Array } | undefined
  let made: { textures: WebGLTexture[]; buffers: WebGLBuffer[] } = { textures: [], buffers: [] }
  let layers: { program: WebGLProgram; shape: WebGLVertexArrayObject; count: number }[] = []

  function setUp() {
    if (!gl || !planted || gl.isContextLost()) return
    const { ground, pictures, tufts, cuts } = planted
    const textures = [gl.createTexture(), gl.createTexture(), gl.createTexture()]
    const buffers: WebGLBuffer[] = []
    const fill = (data: Float32Array) => {
      buffers.push(gl.createBuffer())
      gl.bindBuffer(gl.ARRAY_BUFFER, buffers[buffers.length - 1])
      gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW)
    }
    const bind = (unit: number, kind: number, filter: number) => {
      gl.activeTexture(gl.TEXTURE0 + unit)
      gl.bindTexture(kind, textures[unit])
      for (const wrap of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(kind, wrap, gl.CLAMP_TO_EDGE)
      gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, filter)
      gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
    bind(1, gl.TEXTURE_2D, gl.LINEAR)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ground)
    bind(2, gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR)
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 5, gl.RGBA8, pictures[0].width, pictures[0].height, pictures.length)
    pictures.forEach((picture, i) =>
      gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, picture.width, picture.height, 1, gl.RGBA, gl.UNSIGNED_BYTE, picture),
    )
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false)
    bind(0, gl.TEXTURE_2D, gl.LINEAR)
    layers = [[CUT_VERTEX, CUT, cuts] as const, [TUFT_VERTEX, TUFT, tufts] as const].map(([vertex, fragment, data]) => {
      const program = compile(gl, vertex, fragment)
      const shape = gl.createVertexArray()
      gl.bindVertexArray(shape)
      const attribute = (name: string, count: number, offset: number, each: number) => {
        const at = gl.getAttribLocation(program, name)
        gl.enableVertexAttribArray(at)
        gl.vertexAttribPointer(at, count, gl.FLOAT, false, each * 28, offset * 4)
        gl.vertexAttribDivisor(at, each)
      }
      fill(new Float32Array([0, 0.2, 0.4, 0.6, 0.8, 1].flatMap((up) => [-1, up, 1, up])))
      attribute('corner', 2, 0, 0)
      fill(data)
      attribute('root', 4, 0, 1)
      attribute('own', 3, 4, 1)
      gl.useProgram(program)
      gl.uniform1i(gl.getUniformLocation(program, 'pushed'), 0)
      gl.uniform1i(gl.getUniformLocation(program, 'ground'), 1)
      gl.uniform1i(gl.getUniformLocation(program, 'pictures'), 2)
      gl.uniform2f(gl.getUniformLocation(program, 'size'), size.width, size.height)
      return { program, shape, count: data.length / 7 }
    })
    made = { textures, buffers }
    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
  }
  const lost = (event: Event) => {
    event.preventDefault()
    layers = []
  }
  canvas.addEventListener('webglcontextlost', lost)
  canvas.addEventListener('webglcontextrestored', setUp)

  return {
    canvas,
    // The tufts come sorted from the back to the front.
    plant(tufts: Tuft[], pictures: HTMLCanvasElement[], ground: HTMLCanvasElement, width: number, height: number) {
      Object.assign(size, { width, height })
      canvas.width = ground.width
      canvas.height = ground.height
      const cuts = Array.from({ length: width * 9 }, () => {
        const y = 90 + (height - 70) * Math.random()
        return [Math.random() * width, y, (10 + 0.02 * y) * (0.6 + 0.8 * Math.random()), Math.random() * 1.2 - 0.6, Math.random(), 0, 0]
      })
      planted = {
        ground,
        pictures,
        tufts: new Float32Array(tufts.flatMap(({ x, y, h, index, slant, phase }) => [x, y, h, slant, phase, index, y > 935 ? 0.91 : 0.4 + y * 29e-5])),
        cuts: new Float32Array(cuts.sort((a, b) => a[1] - b[1]).flat()),
      }
      // a new size plants everything again, so the old goes first
      for (const { program, shape } of layers) {
        gl!.deleteProgram(program)
        gl!.deleteVertexArray(shape)
      }
      for (const texture of made.textures) gl!.deleteTexture(texture)
      for (const buffer of made.buffers) gl!.deleteBuffer(buffer)
      setUp()
    },
    // The cursor went from one place to another, both in units of the scene.
    brush(x: number, y: number, toX: number, toY: number, delta: number) {
      const dt = min(delta, 0.034)
      const [alongX, alongY] = [toX - x, toY - y]
      const way = hypot(alongX, alongY)
      const pace = dt ? way / (way + 200 * dt) : 0 // 0 at rest, near 1 for a quick sweep
      if (pace < 0.01 && !awake) return
      let most = 0
      for (let i = 0; i < push.length; i++) {
        let pull = 0
        if (pace >= 0.01) {
          const cx = (((i % across) + 0.5) / across) * size.width
          const cy = ((((i / across) | 0) + 0.5) / down) * size.height
          const t = max(0, min(1, ((cx - x) * alongX + (cy - y) * alongY) / (way * way)))
          const dx = cx - x - alongX * t
          const dy = cy - y - alongY * t
          // It goes over the way the cursor moves, and a little to both sides.
          pull = exp(-(dx * dx + dy * dy) / (2 * REACH * REACH)) * pace * (1.2 * (alongX / way) + (0.7 * dx) / (40 + abs(dx)))
        }
        speed[i] = (speed[i] + (pull * 260 - push[i] * 90) * dt) * exp(-8 * dt)
        push[i] = max(-1.8, min(1.8, push[i] + speed[i] * dt))
        most = max(most, abs(push[i]), abs(speed[i]) * 0.1)
      }
      awake = most > 0.004
      if (!awake) {
        push.fill(0)
        speed.fill(0)
      }
    },
    // How far the grass is pushed over at one place, for the flowers.
    at: (x: number, y: number) =>
      push[max(0, min(down - 1, Math.floor((y / size.height) * down))) * across + max(0, min(across - 1, Math.floor((x / size.width) * across)))],
    // Draws one moment, and says whether it could.
    draw(time: number) {
      if (!gl || !layers.length || gl.isContextLost()) return false
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.activeTexture(gl.TEXTURE0)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R16F, across, down, 0, gl.RED, gl.FLOAT, push)
      for (const { program, shape, count } of awake ? layers : layers.slice(1)) {
        gl.useProgram(program)
        gl.uniform1f(gl.getUniformLocation(program, 'time'), time)
        gl.bindVertexArray(shape)
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 12, count)
      }
      return true
    },
    destroy() {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', setUp)
      gl?.getExtension('WEBGL_lose_context')?.loseContext()
    },
  }
}
