<script setup lang="ts">
const canvasRef = useTemplateRef('canvasRef')

const BASE_VERTEX_SHADER = `
precision highp float;
attribute vec2 a_position;
varying vec2 v_uv;
varying vec2 v_l;
varying vec2 v_r;
varying vec2 v_t;
varying vec2 v_b;
uniform vec2 u_texelSize;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  v_l = v_uv - vec2(u_texelSize.x, 0.0);
  v_r = v_uv + vec2(u_texelSize.x, 0.0);
  v_t = v_uv + vec2(0.0, u_texelSize.y);
  v_b = v_uv - vec2(0.0, u_texelSize.y);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const CLEAR_SHADER = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_texture;
uniform float u_value;

void main() {
  gl_FragColor = u_value * texture2D(u_texture, v_uv);
}
`

const SPLAT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_target;
uniform float u_aspectRatio;
uniform vec3 u_color;
uniform vec2 u_point;
uniform float u_radius;

void main() {
  vec2 p = v_uv - u_point;
  p.x *= u_aspectRatio;
  vec3 splat = exp(-dot(p, p) / u_radius) * u_color;
  vec3 base = texture2D(u_target, v_uv).xyz;
  gl_FragColor = vec4(base + splat, 1.0);
}
`

const ADVECT_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_velocity;
uniform sampler2D u_source;
uniform vec2 u_texelSize;
uniform float u_dt;
uniform float u_dissipation;

void main() {
  vec2 coord = v_uv - u_dt * texture2D(u_velocity, v_uv).xy * u_texelSize;
  vec4 result = texture2D(u_source, coord);
  float decay = 1.0 + u_dissipation * u_dt;
  gl_FragColor = result / decay;
}
`

const DIVERGENCE_SHADER = `
precision mediump float;
varying vec2 v_uv;
varying vec2 v_l;
varying vec2 v_r;
varying vec2 v_t;
varying vec2 v_b;
uniform sampler2D u_velocity;

void main() {
  float L = texture2D(u_velocity, v_l).x;
  float R = texture2D(u_velocity, v_r).x;
  float T = texture2D(u_velocity, v_t).y;
  float B = texture2D(u_velocity, v_b).y;

  vec2 C = texture2D(u_velocity, v_uv).xy;
  if (v_l.x < 0.0) L = -C.x;
  if (v_r.x > 1.0) R = -C.x;
  if (v_t.y > 1.0) T = -C.y;
  if (v_b.y < 0.0) B = -C.y;

  float div = 0.5 * (R - L + T - B);
  gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
}
`

const CURL_SHADER = `
precision mediump float;
varying vec2 v_uv;
varying vec2 v_l;
varying vec2 v_r;
varying vec2 v_t;
varying vec2 v_b;
uniform sampler2D u_velocity;

void main() {
  float L = texture2D(u_velocity, v_l).y;
  float R = texture2D(u_velocity, v_r).y;
  float T = texture2D(u_velocity, v_t).x;
  float B = texture2D(u_velocity, v_b).x;
  float vorticity = R - L - T + B;
  gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
}
`

const VORTICITY_SHADER = `
precision highp float;
varying vec2 v_uv;
varying vec2 v_l;
varying vec2 v_r;
varying vec2 v_t;
varying vec2 v_b;
uniform sampler2D u_velocity;
uniform sampler2D u_curl;
uniform float u_curlStrength;
uniform float u_dt;

void main() {
  float L = texture2D(u_curl, v_l).x;
  float R = texture2D(u_curl, v_r).x;
  float T = texture2D(u_curl, v_t).x;
  float B = texture2D(u_curl, v_b).x;
  float C = texture2D(u_curl, v_uv).x;

  vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
  force /= length(force) + 0.0001;
  force *= u_curlStrength * C;
  force.y *= -1.0;

  vec2 vel = texture2D(u_velocity, v_uv).xy;
  gl_FragColor = vec4(vel + force * u_dt, 0.0, 1.0);
}
`

const PRESSURE_SHADER = `
precision mediump float;
varying vec2 v_uv;
varying vec2 v_l;
varying vec2 v_r;
varying vec2 v_t;
varying vec2 v_b;
uniform sampler2D u_pressure;
uniform sampler2D u_divergence;

void main() {
  float L = texture2D(u_pressure, v_l).x;
  float R = texture2D(u_pressure, v_r).x;
  float T = texture2D(u_pressure, v_t).x;
  float B = texture2D(u_pressure, v_b).x;
  float div = texture2D(u_divergence, v_uv).x;
  float pressure = (L + R + B + T - div) * 0.25;
  gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
}
`

const GRADIENT_SUBTRACT_SHADER = `
precision mediump float;
varying vec2 v_uv;
varying vec2 v_l;
varying vec2 v_r;
varying vec2 v_t;
varying vec2 v_b;
uniform sampler2D u_pressure;
uniform sampler2D u_velocity;

void main() {
  float L = texture2D(u_pressure, v_l).x;
  float R = texture2D(u_pressure, v_r).x;
  float T = texture2D(u_pressure, v_t).x;
  float B = texture2D(u_pressure, v_b).x;
  vec2 vel = texture2D(u_velocity, v_uv).xy;
  vel.xy -= vec2(R - L, T - B);
  gl_FragColor = vec4(vel, 0.0, 1.0);
}
`

const DISPLAY_SHADER = `
precision highp float;
varying vec2 v_uv;
uniform sampler2D u_dye;
uniform float u_dark;

void main() {
  vec3 c = max(texture2D(u_dye, v_uv).rgb, vec3(0.0));
  float m = max(c.r, max(c.g, c.b));
  float safeM = max(m, 0.0001);

  // 柔和压缩高光，避免多处墨水叠加时过曝
  vec3 soft = c / (vec3(1.0) + c * 0.55);

  // 浅色模式：宣纸上的极淡墨韵；深色模式：低亮度微光水雾，不干扰正文阅读
  float lightAlpha = clamp(pow(safeM, 0.9) * 0.28, 0.0, 0.30) * smoothstep(0.005, 0.05, m);
  vec3 lightTint = mix(vec3(0.22, 0.26, 0.32), soft * 0.45 + vec3(0.14, 0.18, 0.24), clamp(m * 0.85, 0.0, 1.0));

  float darkAlpha = clamp(pow(safeM, 0.92) * 0.34, 0.0, 0.38) * smoothstep(0.005, 0.05, m);
  vec3 darkTint = clamp(soft * 0.72, 0.0, 0.78);

  vec3 color = mix(lightTint, darkTint, u_dark);
  float alpha = mix(lightAlpha, darkAlpha, u_dark);

  // 预乘 alpha 输出，与页面底色自然融合
  gl_FragColor = vec4(color * alpha, alpha);
}
`

interface FBO {
  texture: WebGLTexture
  fbo: WebGLFramebuffer
  width: number
  height: number
  texelSizeX: number
  texelSizeY: number
  attach: (unit: number) => number
}

interface DoubleFBO {
  width: number
  height: number
  texelSizeX: number
  texelSizeY: number
  read: FBO
  write: FBO
  swap: () => void
}

interface TextureFormat {
  internalFormat: number
  format: number
  type: number
  filtering: number
}

interface FluidProgram {
  program: WebGLProgram
  uniforms: Record<string, WebGLUniformLocation | null>
}

interface InkPalette {
  r: number
  g: number
  b: number
}

// 东方水墨 / 靛青 / 苍蓝 / 暮紫柔和色调
const LIGHT_PALETTE: InkPalette[] = [
  { r: 0.18, g: 0.26, b: 0.36 }, // 靛灰
  { r: 0.14, g: 0.32, b: 0.34 }, // 苍青
  { r: 0.24, g: 0.22, b: 0.34 }, // 暮紫
  { r: 0.12, g: 0.20, b: 0.28 }, // 远山墨
  { r: 0.26, g: 0.34, b: 0.32 }, // 松烟绿
]

const DARK_PALETTE: InkPalette[] = [
  { r: 0.16, g: 0.36, b: 0.44 }, // 青雾
  { r: 0.18, g: 0.26, b: 0.48 }, // 群青
  { r: 0.28, g: 0.20, b: 0.44 }, // 幽紫
  { r: 0.12, g: 0.38, b: 0.32 }, // 碧水
  { r: 0.32, g: 0.36, b: 0.44 }, // 银墨
]

const SIM_RESOLUTION = 128
const DYE_RESOLUTION = 512
const VELOCITY_DISSIPATION = 0.55
const DYE_DISSIPATION = 0.32
const CURL_STRENGTH = 24
const PRESSURE_ITERATIONS = 18
const PRESSURE_DISSIPATION = 0.8
const SPLAT_RADIUS = 0.0028
const SPLAT_FORCE = 5200

let rafId = 0
let gl: WebGLRenderingContext | null = null
let isWebGL2 = false
let formatInfo: TextureFormat | null = null
let baseVertexShader: WebGLShader | null = null
let programs: Record<string, FluidProgram> = {}
let velocity: DoubleFBO | null = null
let dye: DoubleFBO | null = null
let divergence: FBO | null = null
let curl: FBO | null = null
let pressure: DoubleFBO | null = null
let resizeObserver: (() => void) | null = null
let enablePointer = false

const pointer = {
  x: 0.5,
  y: 0.5,
  prevX: 0.5,
  prevY: 0.5,
  dx: 0,
  dy: 0,
  moved: false,
}

let paletteIndex = 0
let nextAmbientTime = 0
let lastTime = 0

function pickColor(dark: boolean): InkPalette {
  const palette = dark ? DARK_PALETTE : LIGHT_PALETTE
  const base = palette[paletteIndex % palette.length]
  paletteIndex += 1
  const jitter = () => 0.88 + Math.random() * 0.24
  return {
    r: base.r * jitter(),
    g: base.g * jitter(),
    b: base.b * jitter(),
  }
}

function getUniforms(ctx: WebGLRenderingContext, program: WebGLProgram) {
  const uniforms: Record<string, WebGLUniformLocation | null> = {}
  const count = ctx.getProgramParameter(program, ctx.ACTIVE_UNIFORMS) as number
  for (let i = 0; i < count; i++) {
    const info = ctx.getActiveUniform(program, i)
    if (info)
      uniforms[info.name] = ctx.getUniformLocation(program, info.name)
  }
  return uniforms
}

function compileFluidProgram(ctx: WebGLRenderingContext, fsSource: string): FluidProgram {
  const fs = createShader(ctx, 'FRAGMENT_SHADER', fsSource)
  const program = ctx.createProgram()
  if (!program)
    throw new Error('create program failed')
  ctx.attachShader(program, baseVertexShader!)
  ctx.attachShader(program, fs)
  ctx.bindAttribLocation(program, 0, 'a_position')
  ctx.linkProgram(program)
  if (!ctx.getProgramParameter(program, ctx.LINK_STATUS))
    throw new Error(`Unable to initialize the shader program: ${ctx.getProgramInfoLog(program)}`)
  ctx.deleteShader(fs)
  return {
    program,
    uniforms: getUniforms(ctx, program),
  }
}

function canRenderToFormat(ctx: WebGLRenderingContext, fmt: TextureFormat): boolean {
  const tex = ctx.createTexture()
  const fbo = ctx.createFramebuffer()
  if (!tex || !fbo)
    return false
  ctx.bindTexture(ctx.TEXTURE_2D, tex)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, fmt.filtering)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, fmt.filtering)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE)
  ctx.texImage2D(ctx.TEXTURE_2D, 0, fmt.internalFormat, 4, 4, 0, fmt.format, fmt.type, null)
  ctx.bindFramebuffer(ctx.FRAMEBUFFER, fbo)
  ctx.framebufferTexture2D(ctx.FRAMEBUFFER, ctx.COLOR_ATTACHMENT0, ctx.TEXTURE_2D, tex, 0)
  const status = ctx.checkFramebufferStatus(ctx.FRAMEBUFFER)
  ctx.bindFramebuffer(ctx.FRAMEBUFFER, null)
  ctx.deleteTexture(tex)
  ctx.deleteFramebuffer(fbo)
  return status === ctx.FRAMEBUFFER_COMPLETE
}

function getSupportedFormat(ctx: WebGLRenderingContext, webgl2: boolean): TextureFormat {
  if (webgl2) {
    const gl2 = ctx as WebGL2RenderingContext
    gl2.getExtension('EXT_color_buffer_float')
    gl2.getExtension('EXT_color_buffer_half_float')
    const candidate: TextureFormat = {
      internalFormat: gl2.RGBA16F,
      format: gl2.RGBA,
      type: gl2.HALF_FLOAT,
      filtering: gl2.LINEAR,
    }
    if (canRenderToFormat(ctx, candidate))
      return candidate
  }

  const halfFloat = ctx.getExtension('OES_texture_half_float')
  const halfFloatLinear = ctx.getExtension('OES_texture_half_float_linear')
  if (halfFloat) {
    const candidate: TextureFormat = {
      internalFormat: ctx.RGBA,
      format: ctx.RGBA,
      type: halfFloat.HALF_FLOAT_OES,
      filtering: halfFloatLinear ? ctx.LINEAR : ctx.NEAREST,
    }
    if (canRenderToFormat(ctx, candidate))
      return candidate
  }

  return {
    internalFormat: ctx.RGBA,
    format: ctx.RGBA,
    type: ctx.UNSIGNED_BYTE,
    filtering: ctx.LINEAR,
  }
}

function createFBO(ctx: WebGLRenderingContext, w: number, h: number, fmt: TextureFormat): FBO {
  ctx.activeTexture(ctx.TEXTURE0)
  const texture = ctx.createTexture()!
  ctx.bindTexture(ctx.TEXTURE_2D, texture)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MIN_FILTER, fmt.filtering)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_MAG_FILTER, fmt.filtering)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_S, ctx.CLAMP_TO_EDGE)
  ctx.texParameteri(ctx.TEXTURE_2D, ctx.TEXTURE_WRAP_T, ctx.CLAMP_TO_EDGE)
  ctx.texImage2D(ctx.TEXTURE_2D, 0, fmt.internalFormat, w, h, 0, fmt.format, fmt.type, null)

  const fbo = ctx.createFramebuffer()!
  ctx.bindFramebuffer(ctx.FRAMEBUFFER, fbo)
  ctx.framebufferTexture2D(ctx.FRAMEBUFFER, ctx.COLOR_ATTACHMENT0, ctx.TEXTURE_2D, texture, 0)
  ctx.viewport(0, 0, w, h)
  ctx.clear(ctx.COLOR_BUFFER_BIT)

  return {
    texture,
    fbo,
    width: w,
    height: h,
    texelSizeX: 1 / w,
    texelSizeY: 1 / h,
    attach(unit: number) {
      ctx.activeTexture(ctx.TEXTURE0 + unit)
      ctx.bindTexture(ctx.TEXTURE_2D, texture)
      return unit
    },
  }
}

function createDoubleFBO(ctx: WebGLRenderingContext, w: number, h: number, fmt: TextureFormat): DoubleFBO {
  let fbo1 = createFBO(ctx, w, h, fmt)
  let fbo2 = createFBO(ctx, w, h, fmt)
  return {
    width: w,
    height: h,
    texelSizeX: fbo1.texelSizeX,
    texelSizeY: fbo1.texelSizeY,
    get read() {
      return fbo1
    },
    get write() {
      return fbo2
    },
    swap() {
      const temp = fbo1
      fbo1 = fbo2
      fbo2 = temp
    },
  }
}

function disposeFBO(ctx: WebGLRenderingContext, target: FBO | null) {
  if (!target)
    return
  ctx.deleteTexture(target.texture)
  ctx.deleteFramebuffer(target.fbo)
}

function disposeDoubleFBO(ctx: WebGLRenderingContext, target: DoubleFBO | null) {
  if (!target)
    return
  disposeFBO(ctx, target.read)
  disposeFBO(ctx, target.write)
}

function getResolution(ctx: WebGLRenderingContext, resolution: number) {
  let aspectRatio = ctx.drawingBufferWidth / Math.max(1, ctx.drawingBufferHeight)
  if (aspectRatio < 1)
    aspectRatio = 1 / aspectRatio
  const min = Math.round(resolution)
  const max = Math.round(resolution * aspectRatio)
  if (ctx.drawingBufferWidth > ctx.drawingBufferHeight)
    return { width: max, height: min }
  return { width: min, height: max }
}

function initFramebuffers() {
  if (!gl || !formatInfo)
    return

  disposeDoubleFBO(gl, velocity)
  disposeDoubleFBO(gl, dye)
  disposeFBO(gl, divergence)
  disposeFBO(gl, curl)
  disposeDoubleFBO(gl, pressure)

  const simRes = getResolution(gl, SIM_RESOLUTION)
  const dyeRes = getResolution(gl, DYE_RESOLUTION)

  velocity = createDoubleFBO(gl, simRes.width, simRes.height, formatInfo)
  dye = createDoubleFBO(gl, dyeRes.width, dyeRes.height, formatInfo)
  divergence = createFBO(gl, simRes.width, simRes.height, formatInfo)
  curl = createFBO(gl, simRes.width, simRes.height, formatInfo)
  pressure = createDoubleFBO(gl, simRes.width, simRes.height, formatInfo)
}

function blit(target: FBO | null) {
  if (!gl)
    return
  if (target) {
    gl.viewport(0, 0, target.width, target.height)
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fbo)
  }
  else {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  }
  gl.drawArrays(gl.TRIANGLES, 0, 6)
}

function useFluidProgram(name: string) {
  const prog = programs[name]
  gl!.useProgram(prog.program)
  return prog
}

function splat(x: number, y: number, dx: number, dy: number, color: InkPalette, radiusScale = 1) {
  if (!gl || !velocity || !dye)
    return

  const canvas = canvasRef.value
  if (!canvas)
    return

  const aspectRatio = canvas.width / Math.max(1, canvas.height)
  const radius = (aspectRatio > 1 ? SPLAT_RADIUS * aspectRatio : SPLAT_RADIUS) * radiusScale

  const p = useFluidProgram('splat')
  gl.uniform1i(p.uniforms.u_target, velocity.read.attach(0))
  gl.uniform1f(p.uniforms.u_aspectRatio, aspectRatio)
  gl.uniform2f(p.uniforms.u_point, x, y)
  gl.uniform3f(p.uniforms.u_color, dx, dy, 0)
  gl.uniform1f(p.uniforms.u_radius, radius)
  blit(velocity.write)
  velocity.swap()

  gl.uniform1i(p.uniforms.u_target, dye.read.attach(0))
  gl.uniform3f(p.uniforms.u_color, color.r, color.g, color.b)
  blit(dye.write)
  dye.swap()
}

function seedAmbientInk(dark: boolean, count = 4) {
  for (let i = 0; i < count; i++) {
    const x = 0.15 + Math.random() * 0.7
    const y = 0.15 + Math.random() * 0.7
    const angle = Math.random() * Math.PI * 2
    const speed = 180 + Math.random() * 240
    const color = pickColor(dark)
    splat(
      x,
      y,
      Math.cos(angle) * speed,
      Math.sin(angle) * speed,
      { r: color.r * 1.15, g: color.g * 1.15, b: color.b * 1.15 },
      1.6 + Math.random() * 0.9,
    )
  }
}

function step(dt: number, dark: boolean) {
  if (!gl || !velocity || !dye || !divergence || !curl || !pressure)
    return

  gl.disable(gl.BLEND)

  // 1. 计算旋度
  const pCurl = useFluidProgram('curl')
  gl.uniform2f(pCurl.uniforms.u_texelSize, velocity.texelSizeX, velocity.texelSizeY)
  gl.uniform1i(pCurl.uniforms.u_velocity, velocity.read.attach(0))
  blit(curl)

  // 2. 涡量约束，让墨水丝缕持续卷曲
  const pVort = useFluidProgram('vorticity')
  gl.uniform2f(pVort.uniforms.u_texelSize, velocity.texelSizeX, velocity.texelSizeY)
  gl.uniform1i(pVort.uniforms.u_velocity, velocity.read.attach(0))
  gl.uniform1i(pVort.uniforms.u_curl, curl.attach(1))
  gl.uniform1f(pVort.uniforms.u_curlStrength, CURL_STRENGTH)
  gl.uniform1f(pVort.uniforms.u_dt, dt)
  blit(velocity.write)
  velocity.swap()

  // 3. 计算散度
  const pDiv = useFluidProgram('divergence')
  gl.uniform2f(pDiv.uniforms.u_texelSize, velocity.texelSizeX, velocity.texelSizeY)
  gl.uniform1i(pDiv.uniforms.u_velocity, velocity.read.attach(0))
  blit(divergence)

  // 4. 衰减压力场
  const pClear = useFluidProgram('clear')
  gl.uniform1i(pClear.uniforms.u_texture, pressure.read.attach(0))
  gl.uniform1f(pClear.uniforms.u_value, PRESSURE_DISSIPATION)
  blit(pressure.write)
  pressure.swap()

  // 5. Jacobi 迭代求解压力
  const pPress = useFluidProgram('pressure')
  gl.uniform2f(pPress.uniforms.u_texelSize, velocity.texelSizeX, velocity.texelSizeY)
  gl.uniform1i(pPress.uniforms.u_divergence, divergence.attach(0))
  for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
    gl.uniform1i(pPress.uniforms.u_pressure, pressure.read.attach(1))
    blit(pressure.write)
    pressure.swap()
  }

  // 6. 扣除压力梯度，保持不可压缩
  const pGrad = useFluidProgram('gradientSubtract')
  gl.uniform2f(pGrad.uniforms.u_texelSize, velocity.texelSizeX, velocity.texelSizeY)
  gl.uniform1i(pGrad.uniforms.u_pressure, pressure.read.attach(0))
  gl.uniform1i(pGrad.uniforms.u_velocity, velocity.read.attach(1))
  blit(velocity.write)
  velocity.swap()

  // 7. 平流速度场
  const pAdv = useFluidProgram('advect')
  gl.uniform2f(pAdv.uniforms.u_texelSize, velocity.texelSizeX, velocity.texelSizeY)
  gl.uniform1i(pAdv.uniforms.u_velocity, velocity.read.attach(0))
  gl.uniform1i(pAdv.uniforms.u_source, velocity.read.attach(0))
  gl.uniform1f(pAdv.uniforms.u_dt, dt)
  gl.uniform1f(pAdv.uniforms.u_dissipation, VELOCITY_DISSIPATION)
  blit(velocity.write)
  velocity.swap()

  // 8. 平流墨水浓度场
  gl.uniform1i(pAdv.uniforms.u_velocity, velocity.read.attach(0))
  gl.uniform1i(pAdv.uniforms.u_source, dye.read.attach(1))
  gl.uniform1f(pAdv.uniforms.u_dissipation, DYE_DISSIPATION)
  blit(dye.write)
  dye.swap()

  // 9. 处理鼠标/触摸扰动
  if (pointer.moved) {
    pointer.moved = false
    const dx = pointer.dx * SPLAT_FORCE
    const dy = pointer.dy * SPLAT_FORCE
    const speed = Math.min(Math.hypot(pointer.dx, pointer.dy) * 42, 1.4)
    const c = pickColor(dark)
    splat(
      pointer.x,
      pointer.y,
      dx,
      dy,
      { r: c.r * (0.45 + speed * 0.55), g: c.g * (0.45 + speed * 0.55), b: c.b * (0.45 + speed * 0.55) },
      1.0 + speed * 0.45,
    )
  }
}

function render(dark: boolean) {
  if (!gl || !dye)
    return
  gl.bindFramebuffer(gl.FRAMEBUFFER, null)
  gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  const p = useFluidProgram('display')
  gl.uniform1i(p.uniforms.u_dye, dye.read.attach(0))
  gl.uniform1f(p.uniforms.u_dark, dark ? 1.0 : 0.0)
  blit(null)
}

function updatePointer(clientX: number, clientY: number) {
  const x = clientX / Math.max(1, window.innerWidth)
  const y = 1 - clientY / Math.max(1, window.innerHeight)

  const dx = x - pointer.prevX
  const dy = y - pointer.prevY

  pointer.prevX = x
  pointer.prevY = y
  pointer.x = x
  pointer.y = y

  // 忽略首次进入视口的大跳跃
  if (Math.abs(dx) > 0.25 || Math.abs(dy) > 0.25)
    return

  if (Math.hypot(dx, dy) > 0.0005) {
    pointer.dx = dx
    pointer.dy = dy
    pointer.moved = true
  }
}

function handleMouseMove(e: MouseEvent) {
  updatePointer(e.clientX, e.clientY)
}

function handlePointerDown(e: PointerEvent) {
  const dark = document.documentElement.classList.contains('dark')
  const x = e.clientX / Math.max(1, window.innerWidth)
  const y = 1 - e.clientY / Math.max(1, window.innerHeight)
  const angle = Math.random() * Math.PI * 2
  const c = pickColor(dark)
  splat(x, y, Math.cos(angle) * 260, Math.sin(angle) * 260, { r: c.r * 1.35, g: c.g * 1.35, b: c.b * 1.35 }, 1.6)
}

function handleResize() {
  const canvas = canvasRef.value
  if (!canvas || !gl)
    return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const width = Math.floor(window.innerWidth * dpr)
  const height = Math.floor(window.innerHeight * dpr)
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width
    canvas.height = height
    initFramebuffers()
  }
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas)
    return

  const gl2 = canvas.getContext('webgl2', { alpha: true, antialias: true, depth: false, stencil: false, premultipliedAlpha: true })
  if (gl2) {
    gl = gl2
    isWebGL2 = true
  }
  else {
    gl = canvas.getContext('webgl', { alpha: true, antialias: true, depth: false, stencil: false, premultipliedAlpha: true })
    isWebGL2 = false
  }

  if (!gl)
    return

  formatInfo = getSupportedFormat(gl, isWebGL2)
  baseVertexShader = createShader(gl, 'VERTEX_SHADER', BASE_VERTEX_SHADER)

  programs = {
    clear: compileFluidProgram(gl, CLEAR_SHADER),
    splat: compileFluidProgram(gl, SPLAT_SHADER),
    advect: compileFluidProgram(gl, ADVECT_SHADER),
    divergence: compileFluidProgram(gl, DIVERGENCE_SHADER),
    curl: compileFluidProgram(gl, CURL_SHADER),
    vorticity: compileFluidProgram(gl, VORTICITY_SHADER),
    pressure: compileFluidProgram(gl, PRESSURE_SHADER),
    gradientSubtract: compileFluidProgram(gl, GRADIENT_SUBTRACT_SHADER),
    display: compileFluidProgram(gl, DISPLAY_SHADER),
  }

  const vertices = new Float32Array([
    -1,
    -1,
    1,
    -1,
    -1,
    1,
    -1,
    1,
    1,
    -1,
    1,
    1,
  ])
  bindBuffer(gl, 'ARRAY_BUFFER', vertices)
  bindAttribute(gl, programs.display.program, { name: 'a_position', type: 'FLOAT', size: 2 })

  handleResize()
  resizeObserver = handleResize

  const dark = document.documentElement.classList.contains('dark')
  seedAmbientInk(dark, 5)

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  if (prefersReducedMotion) {
    step(0.016, dark)
    step(0.016, dark)
    render(dark)
    window.addEventListener('resize', handleResize, { passive: true })
    return
  }

  lastTime = performance.now()
  nextAmbientTime = lastTime + 2600
  enablePointer = isDesktopPointer()

  window.addEventListener('resize', handleResize, { passive: true })
  if (enablePointer) {
    window.addEventListener('mousemove', handleMouseMove, { passive: true })
    window.addEventListener('pointerdown', handlePointerDown, { passive: true })
  }

  const loop = (now: number) => {
    const dt = Math.min((now - lastTime) / 1000, 0.0167)
    lastTime = now

    // 定期轻柔滴入墨滴，让画面在静止时也保持缓慢流转
    if (now >= nextAmbientTime) {
      seedAmbientInk(isDark.value, 1)
      nextAmbientTime = now + 2400 + Math.random() * 2200
    }

    step(dt, isDark.value)
    render(isDark.value)
    rafId = requestAnimationFrame(loop)
  }

  rafId = requestAnimationFrame(loop)
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  if (resizeObserver)
    window.removeEventListener('resize', resizeObserver)
  if (enablePointer) {
    window.removeEventListener('mousemove', handleMouseMove)
    window.removeEventListener('pointerdown', handlePointerDown)
  }

  if (gl) {
    disposeDoubleFBO(gl, velocity)
    disposeDoubleFBO(gl, dye)
    disposeFBO(gl, divergence)
    disposeFBO(gl, curl)
    disposeDoubleFBO(gl, pressure)
    Object.values(programs).forEach(p => gl!.deleteProgram(p.program))
    if (baseVertexShader)
      gl.deleteShader(baseVertexShader)
  }

  velocity = null
  dye = null
  divergence = null
  curl = null
  pressure = null
  programs = {}
  baseVertexShader = null
  formatInfo = null
  gl = null
})
</script>

<template>
  <canvas ref="canvasRef" pointer-events-none fixed inset-0 w-full h-full z--1 />
</template>
