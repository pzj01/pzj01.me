type WebGLBufferType = 'ARRAY_BUFFER' | 'ELEMENT_ARRAY_BUFFER'
type WebGLShaderUsageType = 'STATIC_DRAW' | 'DYNAMIC_DRAW' | 'STREAM_DRAW'
type ShaderType = 'VERTEX_SHADER' | 'FRAGMENT_SHADER'
type FloatType = Float32Array | Float64Array
type IntType = Int8Array | Int16Array | Int32Array | Uint8Array | Uint16Array | Uint32Array | Uint8ClampedArray
type TypeArray = FloatType | IntType

const AttributeTypeArrays = {
  BYTE: Int8Array,
  UNSIGNED_BYTE: Uint8Array,
  SHORT: Int16Array,
  UNSIGNED_SHORT: Uint16Array,
  INT: Int32Array,
  UNSIGNED_INT: Uint32Array,
  FLOAT: Float32Array,
}

type AttributeType = keyof typeof AttributeTypeArrays

interface AttributeOptions {
  name: string
  type: AttributeType
  size: 1 | 2 | 3 | 4
  normalized?: boolean
  stride?: number
  offset?: number
}

export function bindBuffer(gl: WebGLRenderingContext, type: WebGLBufferType, data: TypeArray, usage: WebGLShaderUsageType = 'STATIC_DRAW') {
  gl.bindBuffer(gl[type], gl.createBuffer())
  gl.bufferData(gl[type], data, gl[usage])
}

export function createProgram(gl: WebGLRenderingContext, vertexShader: WebGLShader, fragmentShader: WebGLShader) {
  const program = gl.createProgram()

  if (!program)
    throw new Error('create program failed')

  gl.attachShader(program, vertexShader)
  gl.attachShader(program, fragmentShader)
  gl.linkProgram(program)

  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(`Unable to initialize the shader program: ${gl.getProgramInfoLog(program)}`)

  return program
}

export function createShader(gl: WebGLRenderingContext, type: ShaderType, source: string) {
  const shader = gl.createShader(gl[type])

  if (!shader)
    throw new Error('create shader failed')

  // 传入着色器源码并编译
  gl.shaderSource(shader, source)
  gl.compileShader(shader)

  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    const info = gl.getShaderInfoLog(shader)
    gl.getShaderInfoLog(shader)
    throw new Error(`An error occurred compiling the shaders: ${info}`)
  }

  return shader
}

export function bindAttribute(gl: WebGLRenderingContext, program: WebGLProgram, options: AttributeOptions) {
  const {
    name,
    size,
    type,
    normalized = false,
    stride = 0,
    offset = 0,
  } = options
  const index = gl.getAttribLocation(program, name)
  gl.enableVertexAttribArray(index)
  gl.vertexAttribPointer(
    index,
    size,
    gl[type],
    normalized,
    stride * AttributeTypeArrays[type].BYTES_PER_ELEMENT,
    offset * AttributeTypeArrays[type].BYTES_PER_ELEMENT,
  )

  return index
}

export function bindAttributes(gl: WebGLRenderingContext, program: WebGLProgram, attrs: AttributeOptions[]) {
  return attrs.reduce((map, attr) => {
    map[attr.name] = bindAttribute(gl, program, attr)
    return map
  }, {} as Record<string, number>)
}
