import { reducedMotion } from './motion'

/**
 * Spiegelnder Teal-Hintergrund: Ein Shader rechnet den bekannten Farbverlauf (siehe html in
 * styles.css) und legt darüber ganz schwach die Spiegelung einer gedachten, leicht welligen
 * Fläche. Alles entsteht auf dem Gerät, es wird nichts geladen.
 * Gezeichnet wird nur, wenn sich etwas ändert (Scrollen, Größe), es gibt keine Dauerschleife.
 */

/** 0 = nur der Farbverlauf, 1 = volle Spiegelung. */
const STRENGTH = 0.53
/** Größe der Wellen in Pixeln. */
const WAVE_SIZE = 195
/** Mehr Auflösung sieht man bei den weichen Formen nicht, sie kostet nur Akku. */
const MAX_PIXEL_RATIO = 2

const VERTEX = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'

const FRAGMENT = `precision highp float;
uniform vec2 size;     // Größe in CSS-Pixeln
uniform float ratio;   // Gerätepixel je CSS-Pixel
uniform vec2 light;    // Verschiebung der Spiegelung

const vec3 BASE = vec3(.043, .078, .078);
const vec3 TEAL = vec3(.22, .827, .824);

float edge(float at, float width, float v) { return smoothstep(at - width, at + width, v); }

// Höhe der welligen Fläche
float height(vec2 p) {
  p = vec2(p.x * .86 + p.y * .5, p.y * .86 - p.x * .5);
  p.y *= .62;
  vec2 o = light * .35;
  vec2 q = p + .75 * vec2(sin(p.y * 1.7 + 1.3 + o.x), sin(p.x * 1.4 + .6 + o.y));
  q += .4 * vec2(sin(q.y * 2.1 + 2.1), sin(q.x * 1.9 - o.x));
  return sin(q.x * 1.5) * .5 + sin(q.y * 1.8 + q.x * .7) * .5;
}

// Helligkeit der gespiegelten Umgebung: oben Himmel mit Lichtbahnen, unten dunkler Boden
float environment(vec2 r) {
  float k = r.x * .62 + r.y;
  float sky = mix(.98, .50, smoothstep(0., .75, r.y));
  sky = mix(sky, 1.12, edge(.30, .012, k) * (1. - edge(.46, .03, k)));
  sky = mix(sky, .62, edge(.50, .02, k) * (1. - edge(.60, .10, k)));
  sky = mix(sky, 1.2, edge(.72, .02, k) * (1. - edge(1.02, .05, k)));
  sky = mix(sky, .46, edge(-.02, .03, k) * (1. - edge(.10, .05, k)) * .55);
  float ground = mix(.05, .50, 1. - smoothstep(-.72, -.06, r.y));
  ground = mix(ground, .98, edge(-.62, .05, -abs(r.y + .80) - .5) * .9);
  ground = mix(ground, .8, edge(.62, .30, abs(r.x)) * .45);
  ground = ground * .99 + .055 * (1. - smoothstep(0., .6, -r.y));
  return mix(ground, sky * .985, edge(0., .018, r.y));
}

float line(float v, float width) { v /= width; return exp(-v * v); }

void main() {
  vec2 p = vec2(gl_FragCoord.x, size.y * ratio - gl_FragCoord.y) / ratio;
  vec2 u = p / size;

  // Farbverlauf wie in styles.css
  float top = 1. - smoothstep(0., .8, length((u - vec2(.5, -.12)) / vec2(1.2, .6)));
  float bottom = 1. - smoothstep(0., .7, length((u - vec2(1., 1.05)) / vec2(.8, .4)));
  vec3 base = mix(BASE, TEAL, top * top * .43 + bottom * .10);

  // Neigung der Fläche an dieser Stelle und der daran gespiegelte Blick
  vec2 w = p / ${WAVE_SIZE.toFixed(1)};
  float e = .5 / ${WAVE_SIZE.toFixed(1)};
  vec2 slope = vec2(height(w + vec2(e, 0.)) - height(w - vec2(e, 0.)),
                    height(w + vec2(0., e)) - height(w - vec2(0., e))) / (2. * e) * .62;
  vec3 view = normalize(vec3((p.x - size.x * .5) / max(620., size.x * 1.6), -(p.y - size.y * .5) / 5200., -1.));
  vec2 r = reflect(view, normalize(vec3(slope.x, -slope.y, 1.))).xy;
  r += vec2(-light.x * .5, .26 + light.y * .35);

  float h = height(w);
  float steep = length(slope);
  float l = environment(r);
  float sheen = .5 + .5 * sin(h * 4.2 + steep * 2.4 + (p.y + p.x * .4) / 210.);
  l += (1.05 - l) * (.12 + .62 * sheen * sheen) * smoothstep(.12, .5, l);
  l *= mix(.985, 1., smoothstep(.45, .95, l));
  l += smoothstep(.93, 1.15, l) * .06;

  float gloss = .5 + .5 * sin(h * 4.6 + steep * 2.6 + (p.y + p.x * .5) / 170.);
  gloss *= gloss;
  float k = r.x * .62 + r.y;
  float rim = line(k - .30, .035) + .8 * line(k - .72, .03) + .7 * line(r.y + .03, .03);
  vec3 c = base * mix(.42, 1.02, smoothstep(.08, .95, l));
  c += vec3(.03, .13, .13) * smoothstep(.80, 1.10, l) * (.18 + .95 * gloss) * (.5 + .9 * top);
  c += vec3(.16, .42, .42) * rim * (.22 + .5 * gloss) * (.55 + .6 * top);
  c = mix(base, c, ${STRENGTH.toFixed(2)});

  // Hauch Rauschen gegen sichtbare Farbstufen in den dunklen Flächen
  c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
  gl_FragColor = vec4(clamp(c, 0., 1.), 1.);
}`

type Draw = (width: number, height: number, ratio: number, x: number, y: number) => void

/** Richtet WebGL ein. null, wenn das Gerät es nicht kann. */
function createDraw(gl: WebGLRenderingContext): Draw | null {
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX],
    [gl.FRAGMENT_SHADER, FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'a')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  // Ein Dreieck, das den ganzen Bildschirm überdeckt
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const size = gl.getUniformLocation(program, 'size')
  const ratioAt = gl.getUniformLocation(program, 'ratio')
  const light = gl.getUniformLocation(program, 'light')
  return (width, height, ratio, x, y) => {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
    gl.uniform2f(size, width, height)
    gl.uniform1f(ratioAt, ratio)
    gl.uniform2f(light, x, y)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

/**
 * Malt die Spiegelung auf das Canvas und lässt sie beim Scrollen mitwandern.
 * Ohne WebGL bleibt das Canvas durchsichtig und der Farbverlauf aus styles.css ist zu sehen.
 * Gibt eine Funktion zum Aufräumen zurück.
 */
export function startReflection(canvas: HTMLCanvasElement): () => void {
  const gl = canvas.getContext('webgl', { antialias: false, depth: false, powerPreference: 'low-power' })
  if (!gl) return () => {}

  let draw = createDraw(gl)
  let current = 0
  let target = 0
  let frame = 0
  let last = 0

  const paint = () => {
    const width = canvas.clientWidth
    const height = canvas.clientHeight
    if (!draw || !width || !height) return
    const ratio = Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO)
    const w = Math.round(width * ratio)
    const h = Math.round(height * ratio)
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    draw(width, height, ratio, current, current * 0.3)
  }

  // Weich zur Zielstellung gleiten und dann stehen bleiben
  const step = (now: number) => {
    const elapsed = Math.min(now - last, 50)
    last = now
    current += (target - current) * (1 - Math.exp(-elapsed / 67))
    if (Math.abs(target - current) < 0.002) current = target
    paint()
    frame = current === target ? 0 : requestAnimationFrame(step)
  }

  const onScroll = (event: Event) => {
    // Eingeloggt scrollt das App-Gerüst, sonst (Login, Registrierung) die ganze Seite
    const el = event.target
    let top: number
    if (el === document) top = window.scrollY
    else if (el instanceof HTMLElement && el.classList.contains('app-scroll')) top = el.scrollTop
    else return
    target = reducedMotion() ? 0 : Math.sin(top / 170) * 0.7
    if (!frame && target !== current) {
      last = performance.now()
      frame = requestAnimationFrame(step)
    }
  }

  // iOS kann den Grafikspeicher einer App im Hintergrund freigeben: dann neu aufbauen
  const onLost = (event: Event) => {
    event.preventDefault()
    draw = null
  }
  const onRestored = () => {
    draw = createDraw(gl)
    paint()
  }
  const onVisible = () => {
    if (!document.hidden) paint()
  }

  const observer = new ResizeObserver(paint)
  observer.observe(canvas)
  document.addEventListener('scroll', onScroll, { capture: true, passive: true })
  document.addEventListener('visibilitychange', onVisible)
  canvas.addEventListener('webglcontextlost', onLost)
  canvas.addEventListener('webglcontextrestored', onRestored)
  paint()

  return () => {
    cancelAnimationFrame(frame)
    observer.disconnect()
    document.removeEventListener('scroll', onScroll, { capture: true })
    document.removeEventListener('visibilitychange', onVisible)
    canvas.removeEventListener('webglcontextlost', onLost)
    canvas.removeEventListener('webglcontextrestored', onRestored)
  }
}
