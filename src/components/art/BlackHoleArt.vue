<script setup lang="ts">
const canvasRef = useTemplateRef('canvasRef')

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

varying vec2 v_uv;
uniform vec2 u_resolution;
uniform float u_time;
uniform float u_dark;
uniform vec2 u_mouse;
uniform float u_pulse;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float value = 0.0;
  float amp = 0.5;
  for (int i = 0; i < 4; i++) {
    value += amp * noise(p);
    p *= 2.03;
    amp *= 0.5;
  }
  return value;
}

mat2 rot(float a) {
  float s = sin(a);
  float c = cos(a);
  return mat2(c, -s, s, c);
}

// 多层闪烁星空（结合微弱银河尘埃带，且会受引力透镜弯曲）
vec3 deepSpace(vec3 dir) {
  float lon = atan(dir.z, dir.x);
  float lat = asin(clamp(dir.y, -1.0, 1.0));
  vec2 sph = vec2(lon, lat);

  vec3 col = vec3(0.0);

  // 极其克制的银河星云尘埃带
  vec2 nebUv = sph * vec2(2.1, 3.2);
  nebUv = nebUv * rot(0.35);
  float band = exp(-pow(nebUv.y * 1.15, 2.0));
  float neb = fbm(nebUv * 1.9 + vec2(1.7, -0.8));
  vec3 nebCol = mix(vec3(0.05, 0.07, 0.14), vec3(0.16, 0.12, 0.18), neb);
  col += nebCol * band * neb * 0.65;

  // 第一层：密集细小远星
  vec2 g1 = sph * 42.0;
  vec2 id1 = floor(g1);
  vec2 f1 = fract(g1) - 0.5;
  float n1 = hash(id1);
  float d1 = length(f1 - (vec2(fract(n1 * 13.7), fract(n1 * 29.3)) - 0.5) * 0.68);
  float tw1 = 0.65 + 0.35 * sin(u_time * (1.2 + fract(n1 * 7.1) * 2.2) + n1 * 40.0);
  float s1 = smoothstep(0.08, 0.015, d1) * step(0.9, n1) * tw1;
  col += mix(vec3(0.75, 0.85, 1.0), vec3(1.0, 0.92, 0.8), fract(n1 * 5.7)) * s1 * 0.7;

  // 第二层：稀疏明亮恒星（带十字微芒）
  vec2 g2 = sph * 18.0 + vec2(3.7, 1.9);
  vec2 id2 = floor(g2);
  vec2 f2 = fract(g2) - 0.5;
  float n2 = hash(id2);
  vec2 p2 = f2 - (vec2(fract(n2 * 19.3), fract(n2 * 47.1)) - 0.5) * 0.55;
  float d2 = length(p2);
  float tw2 = 0.72 + 0.28 * sin(u_time * (0.9 + fract(n2 * 9.3) * 1.6) + n2 * 60.0);
  float core2 = smoothstep(0.065, 0.008, d2) * step(0.96, n2) * tw2;
  float flare = (exp(-abs(p2.x) * 42.0) * exp(-abs(p2.y) * 10.0)
    + exp(-abs(p2.y) * 42.0) * exp(-abs(p2.x) * 10.0)) * step(0.975, n2) * tw2;
  vec3 tint2 = mix(vec3(0.7, 0.84, 1.0), vec3(1.0, 0.86, 0.68), fract(n2 * 11.3));
  col += tint2 * (core2 * 1.1 + flare * 0.45);

  return col;
}

// 远景行星、卫星与绕行飞船（位于黑洞外围安全轨道，由吸积盘方向照亮）
vec4 foregroundSpaceObjects(vec2 screenUv, float aspect) {
  vec3 col = vec3(0.0);
  float alpha = 0.0;

  // --- 1. 左上侧：带光环的远方冰蓝行星（受黑洞方向光照呈月牙相位） ---
  vec2 planetCenter = vec2(-aspect * 0.62, 0.54) + u_mouse * vec2(-0.02, -0.015);
  float planetR = 0.095;
  vec2 pp = screenUv - planetCenter;

  // 斜向行星光环
  vec2 ringP = pp * rot(0.42);
  ringP.y *= 3.6;
  float ringDist = length(ringP);
  float ringMask = smoothstep(planetR * 1.25, planetR * 1.38, ringDist)
    * (1.0 - smoothstep(planetR * 1.95, planetR * 2.15, ringDist));
  float ringGap = 0.65 + 0.35 * sin(ringDist * 130.0);
  float behindPlanet = step(0.0, ringP.y) + step(planetR, length(pp));
  float ringAlpha = ringMask * ringGap * clamp(behindPlanet, 0.0, 1.0) * 0.42;

  col += vec3(0.68, 0.75, 0.86) * ringAlpha;
  alpha = max(alpha, ringAlpha);

  float pd = length(pp);
  if (pd < planetR) {
    float pz = sqrt(max(0.0, planetR * planetR - pd * pd));
    vec3 n = normalize(vec3(pp, pz));
    // 光源指向屏幕中央黑洞吸积盘
    vec3 lightDir = normalize(vec3(-planetCenter, 0.45));
    float diff = max(dot(n, lightDir), 0.0);
    float band = 0.85 + 0.15 * sin(n.y * 16.0 + fbm(n.xy * 6.0) * 1.8);
    float rim = pow(1.0 - max(n.z, 0.0), 3.0) * max(dot(n, lightDir) + 0.25, 0.0);
    vec3 pCol = mix(vec3(0.03, 0.04, 0.06), vec3(0.42, 0.54, 0.68) * band, diff);
    pCol += vec3(0.65, 0.8, 1.0) * rim * 0.45;
    float pAA = smoothstep(planetR, planetR - 0.004, pd);
    col = mix(col, pCol, pAA);
    alpha = max(alpha, pAA);
  }

  // --- 2. 右下侧：微小岩石卫星 ---
  float moonOrbit = u_time * 0.06;
  vec2 moonCenter = vec2(aspect * 0.66 + cos(moonOrbit) * 0.04, -0.52 + sin(moonOrbit) * 0.025)
    + u_mouse * vec2(-0.025, -0.02);
  float moonR = 0.032;
  vec2 mp = screenUv - moonCenter;
  float md = length(mp);
  if (md < moonR) {
    float mz = sqrt(max(0.0, moonR * moonR - md * md));
    vec3 mn = normalize(vec3(mp, mz));
    vec3 mLight = normalize(vec3(-moonCenter, 0.4));
    float mDiff = max(dot(mn, mLight), 0.0);
    float crater = 0.82 + 0.18 * noise(mn.xy * 18.0);
    vec3 mCol = mix(vec3(0.02, 0.025, 0.03), vec3(0.76, 0.72, 0.68) * crater, mDiff);
    float mAA = smoothstep(moonR, moonR - 0.003, md);
    col = mix(col, mCol, mAA);
    alpha = max(alpha, mAA);
  }

  // --- 3. 远方绕行探测器/飞船（微弱轮廓 + 蓝色离子尾焰光点） ---
  float shipT = u_time * 0.095 + 0.8;
  vec2 shipPos = vec2(cos(shipT) * aspect * 0.62, sin(shipT) * 0.42) + u_mouse * vec2(-0.015, -0.01);
  vec2 shipVel = normalize(vec2(-sin(shipT) * aspect * 0.62, cos(shipT) * 0.42));
  vec2 sp = screenUv - shipPos;
  vec2 sLocal = vec2(dot(sp, shipVel), dot(sp, vec2(-shipVel.y, shipVel.x)));

  // 极简航天器剪影（机身 + 两侧太阳能翼）
  float body = smoothstep(0.014, 0.011, abs(sLocal.x)) * smoothstep(0.004, 0.002, abs(sLocal.y));
  float wings = smoothstep(0.004, 0.002, abs(sLocal.x + 0.002)) * smoothstep(0.018, 0.015, abs(sLocal.y));
  float shipMask = clamp(body + wings, 0.0, 1.0);
  // 离子推进器微小蓝白尾迹
  float engine = exp(-length((sLocal - vec2(-0.018, 0.0)) * vec2(22.0, 110.0)))
    * (0.7 + 0.3 * sin(u_time * 12.0));
  float trail = smoothstep(0.0, -0.075, sLocal.x) * exp(-abs(sLocal.y) * 260.0)
    * (1.0 - smoothstep(-0.075, -0.008, -sLocal.x)) * 0.38;

  col = mix(col, vec3(0.86, 0.9, 0.96), shipMask);
  col += vec3(0.45, 0.78, 1.0) * (engine * 0.9 + trail);
  alpha = clamp(max(alpha, max(shipMask, engine * 0.8 + trail)), 0.0, 1.0);

  // --- 4. 零星划过的远方流星 ---
  float meteorCycle = mod(u_time * 0.22, 1.0);
  vec2 mStart = vec2(aspect * 0.85, 0.78);
  vec2 mDir = normalize(vec2(-1.0, -0.45));
  vec2 mHead = mStart + mDir * meteorCycle * 2.4;
  vec2 mp2 = screenUv - mHead;
  float proj = dot(mp2, -mDir);
  float perp = abs(dot(mp2, vec2(mDir.y, -mDir.x)));
  float meteor = smoothstep(0.0, 0.16, proj) * (1.0 - smoothstep(0.16, 0.22, proj))
    * exp(-perp * 320.0) * smoothstep(0.0, 0.08, meteorCycle) * (1.0 - smoothstep(0.75, 0.92, meteorCycle));
  col += vec3(0.85, 0.92, 1.0) * meteor * 0.65;
  alpha = clamp(alpha + meteor * 0.65, 0.0, 1.0);

  return vec4(col, alpha);
}

// 在精确穿过 y = 0 吸积盘平面的交点处采样发光气体
vec4 sampleDisk(vec3 hitPos, vec3 rayDir, float diskInner, float diskOuter) {
  float r = length(hitPos.xz);
  if (r < diskInner || r > diskOuter)
    return vec4(0.0);

  float normR = (r - diskInner) / (diskOuter - diskInner);
  float radialFade = smoothstep(0.0, 0.14, normR) * (1.0 - smoothstep(0.55, 1.0, normR));

  float angle = atan(hitPos.z, hitPos.x);
  float angularSpeed = 1.65 / pow(r, 1.15);
  float spiral = angle + u_time * angularSpeed - log(r) * 5.2;

  vec2 p1 = vec2(cos(spiral), sin(spiral)) * (r * 1.15) + vec2(0.0, u_time * 0.08);
  vec2 p2 = vec2(cos(spiral * 2.0), sin(spiral * 2.0)) * (r * 1.9) - vec2(u_time * 0.06, 0.0);
  float streaks = fbm(p1 * 1.8) * 0.65 + fbm(p2 * 2.2) * 0.35;
  float fineRings = 0.75 + 0.25 * sin(r * 18.0 + streaks * 4.0 - u_time * 0.8);

  float density = radialFade * (0.28 + 1.15 * streaks) * fineRings;

  vec3 tangent = normalize(vec3(-hitPos.z, 0.0, hitPos.x));
  float doppler = clamp(dot(tangent, -rayDir) * 0.62 + 0.92, 0.35, 1.72);

  float temp = clamp(1.0 - normR * 0.92, 0.0, 1.0);
  vec3 colHot = vec3(1.0, 0.97, 0.91);
  vec3 colMid = vec3(1.0, 0.56, 0.18);
  vec3 colCool = vec3(0.45, 0.12, 0.04);
  vec3 col = mix(colCool, mix(colMid, colHot, smoothstep(0.35, 1.0, temp)), temp);
  col = mix(col * vec3(1.0, 0.72, 0.55), col * vec3(1.05, 1.04, 1.02), smoothstep(0.5, 1.4, doppler));

  float intensity = density * doppler * (1.28 + u_pulse * 0.45);
  float alpha = clamp(density * 0.95, 0.0, 0.96);
  return vec4(col * intensity, alpha);
}

void main() {
  float minSide = min(u_resolution.x, u_resolution.y);
  float aspect = u_resolution.x / max(1.0, u_resolution.y);
  vec2 screenUv = (gl_FragCoord.xy - 0.5 * u_resolution) / (0.5 * minSide);
  vec2 uv = screenUv * 1.18;

  // 自动电影级缓慢环绕动画 + 鼠标交互微调
  float autoYaw = u_time * 0.11;
  float autoPitch = 0.22 + sin(u_time * 0.17) * 0.08;
  float autoRoll = sin(u_time * 0.09) * 0.07;

  // 拉远相机，让整个黑洞与吸积盘完整呈现在屏幕内并留出充裕宇宙空间
  vec2 rotatedUv = uv * rot(autoRoll);
  vec3 ro = vec3(0.0, 0.0, 11.4);
  vec3 rd = normalize(vec3(rotatedUv, -2.05));

  float yaw = autoYaw + u_mouse.x * 0.5;
  float pitch = clamp(autoPitch + u_mouse.y * 0.35, -0.85, 0.85);

  ro.yz *= rot(pitch);
  rd.yz *= rot(pitch);
  ro.xz *= rot(yaw);
  rd.xz *= rot(yaw);

  float rs = 1.0;
  float diskInner = 1.52;
  float diskOuter = 3.7 + u_pulse * 0.32;

  vec3 p = ro;
  vec3 d = normalize(rd);

  vec3 hVec = cross(p, d);
  float h2 = dot(hVec, hVec);

  vec3 accum = vec3(0.0);
  float trans = 1.0;
  bool absorbed = false;

  for (int i = 0; i < 128; i++) {
    float r = length(p);

    if (r < rs) {
      absorbed = true;
      break;
    }

    if (r > 18.0 && dot(p, d) > 0.0)
      break;

    float dt = clamp(0.05 * r, 0.035, 0.32);

    float invR2 = 1.0 / (r * r);
    float invR5 = invR2 * invR2 / r;
    vec3 accel = -1.5 * rs * h2 * p * invR5 * (1.0 + u_pulse * 0.1);

    vec3 prevP = p;
    d = normalize(d + accel * dt);
    p += d * dt;

    if ((prevP.y > 0.0 && p.y <= 0.0) || (prevP.y < 0.0 && p.y >= 0.0)) {
      float frac = abs(prevP.y) / (abs(prevP.y - p.y) + 0.00001);
      vec3 hit = mix(prevP, p, frac);
      vec4 disk = sampleDisk(hit, d, diskInner, diskOuter);
      if (disk.a > 0.001) {
        accum += disk.rgb * trans;
        trans *= (1.0 - disk.a * 0.85);
        if (trans < 0.02)
          break;
      }
    }
  }

  vec3 bg = absorbed ? vec3(0.0) : deepSpace(d);
  vec3 col = accum + bg * trans;

  // 叠加外围行星、卫星、飞船与流星
  vec4 fgObj = foregroundSpaceObjects(screenUv, aspect);
  col = mix(col, fgObj.rgb, fgObj.a * (absorbed ? 0.0 : 1.0));

  // ACES 色调映射
  col = (col * (2.51 * col + 0.03)) / (col * (2.43 * col + 0.59) + 0.14);
  col = clamp(col, 0.0, 1.0);

  float shadow = absorbed ? 1.0 : 0.0;
  float glow = clamp(length(accum) * 1.15, 0.0, 1.0);
  float bgMask = clamp(length(bg) * trans * 1.35, 0.0, 1.0);
  float alpha = mix(
    clamp(shadow + glow * 0.92 + fgObj.a * 0.85, 0.0, 1.0),
    clamp(shadow + glow * 0.95 + max(bgMask, fgObj.a), 0.0, 1.0),
    u_dark
  );

  gl_FragColor = vec4(col * alpha, alpha);
}
`

let rafId = 0
let gl: WebGLRenderingContext | null = null
let program: WebGLProgram | null = null
const pointer = { x: 0, y: 0, targetX: 0, targetY: 0, pulse: 0 }

function handleMouseMove(e: MouseEvent) {
  pointer.targetX = (e.clientX / window.innerWidth) * 2 - 1
  pointer.targetY = -((e.clientY / window.innerHeight) * 2 - 1)
}

function handleClick() {
  pointer.pulse = 1.0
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
  const uMouse = gl.getUniformLocation(program, 'u_mouse')
  const uPulse = gl.getUniformLocation(program, 'u_pulse')

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const startTime = performance.now()

  handleResize()
  window.addEventListener('resize', handleResize, { passive: true })
  window.addEventListener('mousemove', handleMouseMove, { passive: true })
  window.addEventListener('click', handleClick, { passive: true })

  const render = () => {
    if (!gl || !canvas)
      return

    pointer.x += (pointer.targetX - pointer.x) * 0.05
    pointer.y += (pointer.targetY - pointer.y) * 0.05
    pointer.pulse *= 0.94

    const t = prefersReducedMotion ? 0 : (performance.now() - startTime) / 1000
    const dark = document.documentElement.classList.contains('dark') ? 1.0 : 0.0

    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT)

    gl.uniform2f(uResolution, canvas.width, canvas.height)
    gl.uniform1f(uTime, t)
    gl.uniform1f(uDark, dark)
    gl.uniform2f(uMouse, pointer.x, pointer.y)
    gl.uniform1f(uPulse, pointer.pulse)

    gl.drawArrays(gl.TRIANGLES, 0, 6)

    if (!prefersReducedMotion)
      rafId = requestAnimationFrame(render)
  }

  render()
})

onUnmounted(() => {
  cancelAnimationFrame(rafId)
  window.removeEventListener('resize', handleResize)
  window.removeEventListener('mousemove', handleMouseMove)
  window.removeEventListener('click', handleClick)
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
