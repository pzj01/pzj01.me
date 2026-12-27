attribute vec3 aPosition;
attribute vec4 aColor;
varying vec4 vColor;

void main() {
  gl_Position = vec4(aPosition, 1.0);  // 输出位置（加w=1，齐次坐标）
  gl_PointSize = 10.0;              // 点的大小
  vColor = aColor;
}