<script setup lang="ts">
const canvasRef = useTemplateRef('canvasRef')

const BALL_COUNT = 16

const VERTEX_SHADER = `
attribute vec2 a_position;
varying vec2 v_uv;

void main() {
  v_uv = a_position * 0.5 + 0.5;
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`

const FRAGMENT_SHADER = `
precision highp float;

#define BALL_COUNT ${BALL_COUNT}

varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_dark;
uniform vec2 u_cutA;
uniform vec2 u_cutB;
uniform float u_cutStrength;
uniform vec4 u_balls[BALL_COUNT];

// 多项式平滑并集：水滴飘近时自然融合
float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

// 平滑差集：鼠标刀锋切开水滴并形成圆润的表面张力切口
float smax(float a, float b, float k) {
  return -smin(-a, -b, k);
}

// 线段 SDF（刀锋轨迹）
float sdCapsule(vec3 p, vec2 a, vec2 b, float r) {
  vec2 pa = p.xy - a;
  vec2 ba = b - a;
  float h = clamp(dot(pa, ba) / (dot(ba, ba) + 0.0001), 0.0, 1.0);
  vec2 q = pa - ba * h;
  return length(vec3(q, p.z * 0.35)) - r;
}

float map(vec3 p) {
  float k = 0.24;
  float d = 100.0;

  for (int i = 0; i < BALL_COUNT; i++) {
    vec4 b = u_balls[i];
    float s = length(p - b.xyz) - b.w;
    d = i == 0 ? s : smin(d, s, k);
  }

  // 当鼠标滑动时，在刀锋轨迹处切开水滴
  if (u_cutStrength > 0.01) {
    float cutRadius = 0.045 + 0.045 * u_cutStrength;
    float blade = sdCapsule(p, u_cutA, u_cutB, cutRadius);
    d = smax(d, -blade, 0.08);
  }

  return d;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.002, 0.0);
  return normalize(vec3(
    map(p + e.xyy) - map(p - e.xyy),
    map(p + e.yxy) - map(p - e.yxy),
    map(p + e.yyx) - map(p - e.yyx)
  ));
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
  uv *= 2.35;

  vec3 ro = vec3(0.0, 0.0, 2.65);
  vec3 rd = normalize(vec3(uv, -1.6));

  float t = 0.0;
  float minDist = 100.0;
  bool hit = false;

  for (int i = 0; i < 64; i++) {
    vec3 p = ro + rd * t;
    float d = map(p);
    minDist = min(minDist, d);
    if (d < 0.0022) {
      hit = true;
      break;
    }
    t += d;
    if (t > 5.4)
      break;
  }

  float edgeAA = smoothstep(0.014, -0.002, minDist);
  if (!hit && edgeAA <= 0.001) {
    gl_FragColor = vec4(0.0);
    return;
  }

  vec3 p = ro + rd * t;
  vec3 n = calcNormal(p);
  vec3 v = -rd;

  float ndotv = clamp(dot(n, v), 0.0, 1.0);
  // 真实水滴 Fresnel 边缘反射
  float fresnel = pow(1.0 - ndotv, 3.2);

  // 主光源（左上）与水滴内部折射聚光（右下焦散高光）
  vec3 l1 = normalize(vec3(-0.52, 0.72, 0.62));
  vec3 h1 = normalize(l1 + v);
  float specSharp = pow(max(dot(n, h1), 0.0), 110.0);
  float specSoft = pow(max(dot(n, h1), 0.0), 18.0);

  // 透射聚焦：水滴底部/背光侧会有一道柔和的亮斑
  vec3 lBack = normalize(vec3(0.45, -0.68, 0.58));
  float caustic = pow(max(dot(n, lBack), 0.0), 4.0) * (1.0 - fresnel * 0.4);

  // 清澈水滴底色（极淡的冰水蓝白，绝不发浑）
  vec3 waterDark = vec3(0.72, 0.87, 0.99);
  vec3 waterLight = vec3(0.84, 0.93, 1.0);
  vec3 waterTint = mix(waterLight, waterDark, u_dark);

  // 浅色模式下边缘有一圈极淡的冷灰阴影增强立体感
  vec3 rimDark = vec3(0.88, 0.95, 1.0);
  vec3 rimLight = vec3(0.48, 0.64, 0.78);
  vec3 rimColor = mix(rimLight, rimDark, u_dark);

  vec3 col = waterTint * (0.65 + caustic * 0.35);
  col = mix(col, rimColor, fresnel * 0.58);
  col += specSoft * vec3(0.28, 0.34, 0.4);
  col += specSharp * vec3(1.35, 1.38, 1.42);
  col += caustic * vec3(0.22, 0.3, 0.36);

  // 清透水滴：中间更透明，边缘和反光处更明显
  float baseAlpha = mix(0.2, 0.16, u_dark);
  float alpha = hit
    ? clamp(baseAlpha + fresnel * mix(0.5, 0.58, u_dark) + specSharp * 0.85 + caustic * 0.14, 0.0, 0.94)
    : edgeAA * mix(0.32, 0.28, u_dark);

  col = clamp(col, 0.0, 1.0);
  gl_FragColor = vec4(col * alpha, alpha);
}
`

interface SpaceBall {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  r: number
}

// 大小错落的半径池（微水珠 / 中水滴 / 大水滴）
const RADIUS_POOL = [
  0.065,
  0.075,
  0.085,
  0.095,
  0.11,
  0.125,
  0.14,
  0.155,
  0.17,
  0.19,
  0.22,
  0.25,
  0.1,
  0.135,
  0.2,
  0.16,
]

let rafId = 0
let gl: WebGLRenderingContext | null = null
let program: WebGLProgram | null = null
let spaceBalls: SpaceBall[] = []
let enablePointer = false
const ballUniformData = new Float32Array(BALL_COUNT * 4)

// 鼠标刀锋状态（记录上一位置与当前位置形成切割线段）
const blade = {
  ax: 0,
  ay: 0,
  bx: 0,
  by: 0,
  targetX: 0,
  targetY: 0,
  strength: 0,
  hasMoved: false,
}

function getWorldBounds() {
  const aspect = window.innerWidth / Math.max(1, window.innerHeight)
  const halfH = 1.15
  const halfW = halfH * aspect * 1.1
  return { halfW, halfH, halfZ: 0.48 }
}

function initSpaceBalls() {
  const { halfW, halfH, halfZ } = getWorldBounds()
  spaceBalls = []

  for (let i = 0; i < BALL_COUNT; i++) {
    const r = RADIUS_POOL[i % RADIUS_POOL.length]
    const speed = 0.08 + Math.random() * 0.14
    const angle = Math.random() * Math.PI * 2
    spaceBalls.push({
      x: (Math.random() * 2 - 1) * halfW,
      y: (Math.random() * 2 - 1) * halfH,
      z: (Math.random() * 2 - 1) * halfZ,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      vz: (Math.random() * 2 - 1) * 0.05,
      r,
    })
  }
}

function screenToWorld(clientX: number, clientY: number) {
  const w = Math.max(1, window.innerWidth)
  const h = Math.max(1, window.innerHeight)
  const minSide = Math.min(w, h)
  // 与 shader 中的 uv 映射保持一致，确保刀锋位置精准对准鼠标指针
  const wx = ((clientX - 0.5 * w) / minSide) * 2.35 * (2.65 / 1.6)
  const wy = (-(clientY - 0.5 * h) / minSide) * 2.35 * (2.65 / 1.6)
  return { wx, wy }
}

function handleMouseMove(e: MouseEvent) {
  const { wx, wy } = screenToWorld(e.clientX, e.clientY)
  if (!blade.hasMoved) {
    blade.ax = wx
    blade.ay = wy
    blade.bx = wx
    blade.by = wy
    blade.hasMoved = true
  }

  const moveDist = Math.hypot(wx - blade.targetX, wy - blade.targetY)
  blade.targetX = wx
  blade.targetY = wy

  // 鼠标滑动越快，刀锋切割力度越强
  if (moveDist > 0.008)
    blade.strength = Math.min(1.0, blade.strength + moveDist * 1.6)
}

function handleResize() {
  const canvas = canvasRef.value
  if (!canvas || !gl)
    return
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  canvas.width = Math.floor(window.innerWidth * dpr)
  canvas.height = Math.floor(window.innerHeight * dpr)
  gl.viewport(0, 0, canvas.width, canvas.height)
}

onMounted(() => {
  const canvas = canvasRef.value
  if (!canvas)
    return

  gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true })
  if (!gl)
    return

  const vs = createShader(gl, 'VERTEX_SHADER', VERTEX_SHADER)
  const fs = createShader(gl, 'FRAGMENT_SHADER', FRAGMENT_SHADER)
  program = createProgram(gl, vs, fs)
  gl.useProgram(program)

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
  bindAttribute(gl, program, { name: 'a_position', type: 'FLOAT', size: 2 })

  const uResolution = gl.getUniformLocation(program, 'u_resolution')
  const uTime = gl.getUniformLocation(program, 'u_time')
  const uDark = gl.getUniformLocation(program, 'u_dark')
  const uCutA = gl.getUniformLocation(program, 'u_cutA')
  const uCutB = gl.getUniformLocation(program, 'u_cutB')
  const uCutStrength = gl.getUniformLocation(program, 'u_cutStrength')
  const uBalls = gl.getUniformLocation(program, 'u_balls')

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const startTime = performance.now()
  let lastTime = startTime

  initSpaceBalls()
  handleResize()
  enablePointer = isDesktopPointer()
  window.addEventListener('resize', handleResize, { passive: true })
  if (enablePointer)
    window.addEventListener('mousemove', handleMouseMove, { passive: true })

  const render = () => {
    if (!gl || !canvas)
      return

    const now = performance.now()
    const dt = Math.min(0.05, (now - lastTime) / 1000)
    lastTime = now

    // 更新刀锋线段并让切割痕迹缓慢收尾愈合
    blade.ax += (blade.bx - blade.ax) * 0.22
    blade.ay += (blade.by - blade.ay) * 0.22
    blade.bx += (blade.targetX - blade.bx) * 0.45
    blade.by += (blade.targetY - blade.by) * 0.45
    blade.strength *= 0.9

    const { halfW, halfH, halfZ } = getWorldBounds()
    const segDx = blade.bx - blade.ax
    const segDy = blade.by - blade.ay
    const segLen2 = segDx * segDx + segDy * segDy + 0.0001

    if (!prefersReducedMotion) {
      for (let i = 0; i < BALL_COUNT; i++) {
        const b = spaceBalls[i]

        // 刀锋切过水滴中心附近时，向切割线两侧轻轻推开
        if (blade.strength > 0.08) {
          const tSeg = Math.max(0, Math.min(1, ((b.x - blade.ax) * segDx + (b.y - blade.ay) * segDy) / segLen2))
          const closestX = blade.ax + segDx * tSeg
          const closestY = blade.ay + segDy * tSeg
          const dx = b.x - closestX
          const dy = b.y - closestY
          const dist = Math.hypot(dx, dy) + 0.001
          const cutZone = b.r + 0.22
          if (dist < cutZone) {
            const push = (1 - dist / cutZone) * blade.strength * 1.1
            b.vx += (dx / dist) * push * dt
            b.vy += (dy / dist) * push * dt
          }
        }

        // 柔和限速，维持太空失重慢漂
        const spd = Math.hypot(b.vx, b.vy)
        const maxSpd = 0.28
        if (spd > maxSpd) {
          b.vx = (b.vx / spd) * maxSpd
          b.vy = (b.vy / spd) * maxSpd
        }

        b.x += b.vx * dt
        b.y += b.vy * dt
        b.z += b.vz * dt

        if (b.x < -halfW) {
          b.x = -halfW
          b.vx = Math.abs(b.vx)
        }
        else if (b.x > halfW) {
          b.x = halfW
          b.vx = -Math.abs(b.vx)
        }

        if (b.y < -halfH) {
          b.y = -halfH
          b.vy = Math.abs(b.vy)
        }
        else if (b.y > halfH) {
          b.y = halfH
          b.vy = -Math.abs(b.vy)
        }

        if (b.z < -halfZ) {
          b.z = -halfZ
          b.vz = Math.abs(b.vz)
        }
        else if (b.z > halfZ) {
          b.z = halfZ
          b.vz = -Math.abs(b.vz)
        }
      }
    }

    for (let i = 0; i < BALL_COUNT; i++) {
      const b = spaceBalls[i]
      const offset = i * 4
      ballUniformData[offset] = b.x
      ballUniformData[offset + 1] = b.y
      ballUniformData[offset + 2] = b.z
      ballUniformData[offset + 3] = b.r
    }

    const t = prefersReducedMotion ? 0 : (now - startTime) / 1000
    const dark = document.documentElement.classList.contains('dark') ? 1.0 : 0.0

    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.uniform2f(uResolution, canvas.width, canvas.height)
    gl.uniform1f(uTime, t)
    gl.uniform1f(uDark, dark)
    gl.uniform2f(uCutA, blade.ax, blade.ay)
    gl.uniform2f(uCutB, blade.bx, blade.by)
    gl.uniform1f(uCutStrength, blade.strength)
    gl.uniform4fv(uBalls, ballUniformData)

    gl.drawArrays(gl.TRIANGLES, 0, 6)

    if (!prefersReducedMotion)
      rafId = requestAnimationFrame(render)
  }

  render()
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', handleResize)
  if (enablePointer)
    window.removeEventListener('mousemove', handleMouseMove)
  spaceBalls = []
  if (gl && program) {
    gl.deleteProgram(program)
    program = null
  }
  gl = null
})
</script>

<template>
  <canvas ref="canvasRef" pointer-events-none fixed inset-0 w-full h-full z--1 />
</template>
