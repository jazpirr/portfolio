import { useEffect, useRef } from 'react'
import { reducedMotion } from './effects'

/**
 * Fixed WebGL background: glossy dark ribbons that slowly flow down the
 * left and right edges, lit with a warm accent rim. Scrolling bends them a
 * little. Rendered at reduced resolution and ~30 fps, paused when the tab is
 * hidden, a single still frame for reduced motion, and a plain background if
 * WebGL isn't available.
 */

const VERT = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform float uScroll;
uniform vec3 uBg;
uniform vec3 uAccent;
uniform float uDark;

// One glossy ribbon. side = -1 (left) or 1 (right). Returns colour in rgb, coverage in a.
vec4 ribbon(vec2 p, float side, float phase, float width, float reach) {
  float aspect = uRes.x / uRes.y;
  float t = uTime * 0.22 + uScroll * 0.0011 + phase;
  float y = p.y;
  // on narrow (phone) screens the ribbons get thinner and hug the edges
  float narrow = clamp(aspect / 1.6, 0.3, 1.0);
  float cx = side * aspect * (1.06 - reach * narrow * (0.55 + 0.45 * sin(y * 1.6 + t)) - 0.05 * narrow * sin(y * 3.4 - t * 1.3));
  float w = (width + 0.06 * sin(y * 2.2 + t * 0.8 + phase)) * narrow;
  float u = (p.x - cx) / w;
  if (abs(u) > 1.0) return vec4(0.0);

  // fake a twisting tube: rotate the surface normal along its length
  float twist = sin(y * 2.3 + t * 0.9 + phase) * 1.1;
  float nz = sqrt(max(0.0, 1.0 - u * u));
  vec3 n = normalize(vec3(u * cos(twist), 0.45 * sin(y * 2.8 + t), nz));
  vec3 L = normalize(vec3(-side * 0.55, 0.55, 0.75));
  float diff = max(dot(n, L), 0.0);
  float spec = pow(max(reflect(-L, n).z, 0.0), 36.0);
  float rim = pow(1.0 - nz, 2.6);

  vec3 base = mix(vec3(0.90, 0.90, 0.92), vec3(0.035, 0.035, 0.04), uDark);
  vec3 col = base + diff * mix(0.05, 0.11, uDark);
  col += spec * mix(0.55, 0.85, uDark);
  col += rim * uAccent * mix(0.7, 1.15, uDark);
  float a = smoothstep(1.0, 0.82, abs(u));
  return vec4(col, a);
}

void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - uRes) / uRes.y; // y in [-1, 1]
  vec3 col = uBg;

  // soft warm haze near each edge
  float aspect = uRes.x / uRes.y;
  float edge = smoothstep(aspect * 0.35, aspect * 1.05, abs(p.x));
  col += uAccent * edge * mix(0.015, 0.035, uDark);

  vec4 r;
  r = ribbon(p, -1.0, 0.0, 0.24, 0.20); col = mix(col, r.rgb, r.a);
  r = ribbon(p, -1.0, 2.1, 0.09, 0.32); col = mix(col, r.rgb, r.a * 0.9);
  r = ribbon(p, 1.0, 1.3, 0.26, 0.18); col = mix(col, r.rgb, r.a);
  r = ribbon(p, 1.0, 3.7, 0.08, 0.30); col = mix(col, r.rgb, r.a * 0.9);

  gl_FragColor = vec4(col, 1.0);
}
`

const hexToRgb = (hex: string) => {
  const h = hex.trim().replace('#', '')
  const n = parseInt(h.length === 3 ? h.replace(/./g, (c) => c + c) : h, 16)
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]
}

export function Backdrop() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) return // the plain page background shows instead

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'aPos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const u = (name: string) => gl.getUniformLocation(prog, name)
    const uRes = u('uRes')
    const uTime = u('uTime')
    const uScroll = u('uScroll')
    const uBg = u('uBg')
    const uAccent = u('uAccent')
    const uDark = u('uDark')

    // render below screen resolution — the ribbons are soft, so this is invisible but cheap
    const SCALE = 0.6
    const resize = () => {
      canvas.width = Math.max(1, Math.round(window.innerWidth * SCALE))
      canvas.height = Math.max(1, Math.round(window.innerHeight * SCALE))
      gl.viewport(0, 0, canvas.width, canvas.height)
      gl.uniform2f(uRes, canvas.width, canvas.height)
    }
    const readTheme = () => {
      const cs = getComputedStyle(document.documentElement)
      const bg = hexToRgb(cs.getPropertyValue('--bg') || '#0a0a0a')
      const ac = hexToRgb(cs.getPropertyValue('--accent') || '#ff6b3d')
      gl.uniform3f(uBg, bg[0], bg[1], bg[2])
      gl.uniform3f(uAccent, ac[0], ac[1], ac[2])
      gl.uniform1f(uDark, document.documentElement.dataset.theme === 'light' ? 0 : 1)
    }

    let raf = 0
    let last = 0
    let scroll = window.scrollY
    const t0 = performance.now()
    const draw = (now: number) => {
      // ease the scroll value so the bend follows smoothly
      scroll += (window.scrollY - scroll) * 0.1
      gl.uniform1f(uTime, (now - t0) / 1000)
      gl.uniform1f(uScroll, scroll)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    }
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop)
      if (document.hidden || now - last < 33) return
      last = now
      draw(now)
    }

    resize()
    readTheme()
    const onResize = () => {
      resize()
      if (reducedMotion()) draw(performance.now())
    }
    const onTheme = () => {
      readTheme()
      if (reducedMotion()) draw(performance.now())
    }
    window.addEventListener('resize', onResize)
    window.addEventListener('themechange', onTheme)
    if (reducedMotion()) draw(t0)
    else raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', onResize)
      window.removeEventListener('themechange', onTheme)
    }
  }, [])

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 bg-bg">
      <canvas ref={ref} className="absolute inset-0 h-full w-full" />
    </div>
  )
}
