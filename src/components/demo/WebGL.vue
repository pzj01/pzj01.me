<script lang="ts" setup>
import fragment from './fragment.glsl?raw'
import vertex from './vertex.glsl?raw'

const canvas = useTemplateRef('webgl-canvas')

onMounted(() => {
  if (!canvas.value)
    return

  const gl = canvas.value.getContext('webgl')

  if (!gl) {
    console.error('WebGL not supported')
    return
  }

  canvas.value.width = canvas.value.clientWidth *  devicePixelRatio
  canvas.value.height = canvas.value.clientHeight * devicePixelRatio

  const vertexShader = createShader(gl, 'VERTEX_SHADER', vertex)
  const fragmentShader = createShader(gl, 'FRAGMENT_SHADER', fragment)

  const program = createProgram(gl, vertexShader, fragmentShader)

  gl.useProgram(program)
  const length = Math.floor(Math.random() * 10000)
  const positions = Array.from(
    { length },
    () => {
      const angle =  Math.PI * 2 * Math.random()
      const position = [
        Math.cos(angle), // x
        Math.sin(angle), // y
        0 // z
      ]
      const color = [
        Math.random(), // r
        Math.random(), // g
        Math.random(), // b
        1.0           // a
      ]
      return [...position, ...color].map(n => n.toFixed(2)).map(Number)
    }
  )
  .flat()
  console.log('positions', positions);
  bindBuffer(gl, 'ARRAY_BUFFER', new Float32Array(positions))
  
  bindAttributes(gl, program, [
    { name: 'aPosition', type: 'FLOAT', size: 3 },
    { name: 'aColor', type: 'FLOAT', size: 4, offset: 3 },
  ])

  gl.viewport(0, 0, gl.canvas.width, gl.canvas.height)
  gl.clearColor(0, 0, 0, 0)
  gl.clear(gl.COLOR_BUFFER_BIT)
  gl.drawArrays(gl.LINES, 0, length - 1)
})
</script>

<template>
  <canvas ref="webgl-canvas" class="w-full h-184 mx-auto border rounded-lg">
    your browser does not support the canvas element.
    您的浏览器不支持 canvas 元素。
  </canvas>
</template>
