import { useEffect, useRef } from 'react'
import { still } from '../lib/motion'
import { schemeOf, usePrefs } from '../lib/prefs'
import { glColor, schemes } from '../lib/themes'

// The hero's moving graphic, from our Lucid site: threads of light drift up, bend away from the pointer, ring out on a
// click, and are drawn as 4 px dots (8 x 8 Bayer dither). Stops while it is off screen.

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;      // 0..1, y up
uniform float uMouseOn;   // 0..1 fade
uniform vec3 uClick;      // x, y (0..1), age in seconds
uniform vec3 uBg, uAccent, uInk;

float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float fbm(vec2 p){
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++){ v += a * noise(p); p = p * 2.03 + vec2(17.1, 9.7); a *= 0.5; }
  return v;
}
float bayer2(vec2 a){ a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a){ return bayer2(0.5 * a) * 0.25 + bayer2(a); }
float bayer8(vec2 a){ return bayer4(0.5 * a) * 0.25 + bayer2(a); }

void main(){
  float aspect = uRes.x / uRes.y;
  vec2 st = gl_FragCoord.xy / uRes;
  vec2 uv = vec2(st.x * aspect, st.y);

  // Cursor acts as a repelling lens.
  vec2 m = vec2(uMouse.x * aspect, uMouse.y);
  vec2 d = uv - m;
  float r = length(d);
  uv += normalize(d + 1e-4) * 0.16 * uMouseOn * exp(-r * r * 9.0);

  // Click shockwave.
  vec2 c = vec2(uClick.x * aspect, uClick.y);
  float cr = length(uv - c);
  float ring = exp(-pow((cr - uClick.z * 0.9) * 11.0, 2.0)) * exp(-uClick.z * 1.4);
  uv += normalize(uv - c + 1e-4) * ring * 0.05;

  float t = uTime * 0.07;
  vec2 p = uv * vec2(1.35, 1.9);
  p.y -= t * 2.2;                       // upward drift
  p.x += sin(uv.y * 2.4 + uTime * 0.18) * 0.18;

  vec2 q = vec2(fbm(p + vec2(0.0, t)), fbm(p + vec2(5.2, 1.3) - t));
  vec2 w = vec2(fbm(p + 2.6 * q + vec2(1.7, 9.2) + t * 0.6), fbm(p + 2.6 * q + vec2(8.3, 2.8) - t * 0.5));
  float n = fbm(p + 2.8 * w);

  float ridges = pow(1.0 - abs(n * 2.0 - 1.0), 5.0);        // thin glowing veins
  float body = smoothstep(0.55, 1.0, n) * 0.32;            // soft mass under the veins
  float v = pow(max(ridges * 0.9, body), 1.25) + ring * 0.7;

  // Keep the middle calm so headline text stays legible.
  vec2 cc = (st - 0.5) * vec2(0.85, 1.6);
  float centre = smoothstep(0.12, 0.78, length(cc));
  v *= 0.04 + 0.96 * centre;
  // Fade towards the bottom edge.
  v *= smoothstep(0.0, 0.22, st.y) * 0.65 + 0.35;
  v = clamp(v, 0.0, 1.0);

  float th = bayer8(gl_FragCoord.xy);
  float on = step(th, v);
  // The scheme's own colours: from its shadow through the accent to the brightest threads.
  vec3 fg = mix(mix(uBg, uAccent, 0.3), uAccent, smoothstep(0.1, 0.6, v));
  fg = mix(fg, mix(uAccent, uInk, 0.6), smoothstep(0.75, 1.0, v));
  gl_FragColor = vec4(mix(uBg, fg, on), 1.0);
}
`

const CELL = 4

export default function Dither() {
  const ref = useRef<HTMLCanvasElement>(null), paint = useRef<(scheme: string) => void>(undefined)
  const scheme = schemeOf(usePrefs().theme)
  useEffect(() => {
    const el = ref.current!, gl = el.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
    if (!gl) return
    const program = gl.createProgram()
    for (const [type, code] of [[gl.VERTEX_SHADER, 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(type)!
      gl.shaderSource(s, code); gl.compileShader(s); gl.attachShader(program, s)
    }
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    const corner = gl.getAttribLocation(program, 'p')
    gl.enableVertexAttribArray(corner); gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)
    const at = (name: string) => gl.getUniformLocation(program, name)
    const uRes = at('uRes'), uTime = at('uTime'), uMouse = at('uMouse'), uMouseOn = at('uMouseOn'), uClick = at('uClick')
    const mouse = { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5, on: 0, ton: 0 }, click = { x: 0.5, y: 0.5, at: -1e5 }, start = performance.now()
    let visible = true, raf = 0
    const frame = (now: number) => {
      const w = Math.max(2, Math.ceil(el.clientWidth / CELL)), h = Math.max(2, Math.ceil(el.clientHeight / CELL))
      if (el.width !== w || el.height !== h) { el.width = w; el.height = h; gl.viewport(0, 0, w, h) }
      mouse.x += (mouse.tx - mouse.x) * 0.08; mouse.y += (mouse.ty - mouse.y) * 0.08; mouse.on += (mouse.ton - mouse.on) * 0.06
      gl.uniform2f(uRes, w, h); gl.uniform1f(uTime, still ? 12 : 12 + (now - start) / 1000)
      gl.uniform2f(uMouse, mouse.x, mouse.y); gl.uniform1f(uMouseOn, mouse.on)
      gl.uniform3f(uClick, click.x, click.y, Math.min(8, (now - click.at) / 1000))
      gl.drawArrays(gl.TRIANGLES, 0, 3)
      raf = !still && visible ? requestAnimationFrame(frame) : 0
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(frame) }
    paint.current = (name) => {
      const [bg, , accent, , ink] = schemes[name];
      ([['uBg', bg], ['uAccent', accent], ['uInk', ink]] as const).forEach(([n, c]) => gl.uniform3fv(at(n), glColor(c)))
      kick()
    }
    const local = (e: PointerEvent) => { const r = el.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width, y: 1 - (e.clientY - r.top) / r.height } }
    const move = (e: PointerEvent) => { const p = local(e); mouse.tx = p.x; mouse.ty = p.y; mouse.ton = p.y > 0 && p.y < 1 ? 1 : 0 }
    const down = (e: PointerEvent) => { const p = local(e); if (p.y > 0 && p.y < 1) { click.x = p.x; click.y = p.y; click.at = performance.now() } }
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick() })
    io.observe(el)
    const resize = () => kick()
    addEventListener('resize', resize)
    if (!still) { addEventListener('pointermove', move, { passive: true }); addEventListener('pointerdown', down, { passive: true }) }
    return () => { cancelAnimationFrame(raf); visible = false; io.disconnect(); removeEventListener('resize', resize); removeEventListener('pointermove', move); removeEventListener('pointerdown', down) }
  }, [])
  useEffect(() => paint.current?.(scheme), [scheme])
  return <canvas className="dither" ref={ref} aria-hidden="true" />
}
