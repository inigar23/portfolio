// Preloader. A night-ink page counts the real loading of the first scene,
// then the dark comes apart into soft feathery cloud that drifts aside to show the book.

const MIN_TIME = 1400 // ms the counter stays up, so a cached visit still reads as an opening
const HOLD = 260      // ms at 100% before the clouds move
const PART = 2800     // ms for the clouds to clear the screen

const VERT = 'attribute vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }'
const FRAG = `precision highp float;
uniform vec2 uRes; uniform float uT, uSeed;
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p), u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++){ s += a * noise(p); p = p * 2.07 + vec2(1.7, 9.2); a *= .5; } return s; }
void main(){
  vec2 uv = (gl_FragCoord.xy - .5 * uRes) / uRes.y;
  float t = uT;
  // the two halves drift apart and lift a little; everything swells slightly as it goes
  float side = uv.x / (abs(uv.x) + .12);
  vec2 p = (uv - vec2(side * .62, -.1) * t) / (1. + .3 * t);
  // feathery strands: large soft masses swept slightly on the diagonal, curled by a slow warp,
  // with fine fibres that fray their edges
  vec2 d = mat2(.98, .2, -.2, .98) * p;
  vec2 s = d * vec2(.75, 1.6) + uSeed;
  s += 1.1 * vec2(fbm(d * 1.1 + uSeed), fbm(d * 1.1 - uSeed)) - .55;
  float w = fbm(s * 1.15) + (fbm(s * vec2(1.3, 6.) + 4.1) - .5) * .38;
  w = smoothstep(.28, .76, w);   // spread the values so strands and gaps separate cleanly
  float r = length(uv * vec2(.75, 1.));
  // one rising threshold: the gaps between the strands open first, then the thinner strands go,
  // the middle a little ahead of the edges; at the start everything is above it and the page is white
  float th = -.36 + 1.5 * t + .25 * t * (1. - smoothstep(0., .8, r));
  float a = smoothstep(th, th + .34, w);
  a *= 1. - .12 * smoothstep(.05, .35, t);   // soft, slightly translucent once they are clouds
  a *= 1. - smoothstep(.78, 1., t);
  // night ink with faint moonlit strands, which turn into pale cloud as they part
  vec3 night = mix(vec3(.027, .043, .102), vec3(.16, .22, .38), w * w);
  vec3 pale = mix(vec3(.42, .52, .72), vec3(.8, .86, .97), smoothstep(th, th + .45, w));
  vec3 col = mix(night, pale, smoothstep(.0, .22, t));
  gl_FragColor = vec4(col * a, a);
}`

export function createIntro(root, reduce) {
  const count = root.querySelector('.percent b'), bar = root.querySelector('.bar'), canvas = root.querySelector('canvas')
  const born = performance.now()
  let target = 0, shown = 0, last = born, raf, finished

  function tick(now) {
    const dt = Math.min(.1, (now - last) / 1000); last = now
    // ease toward the real figure, never faster than a steady sweep and never backward
    shown = Math.min(target, shown + Math.max((target - shown) * (1 - Math.exp(-dt * 5)), dt * .12))
    const n = Math.floor(shown * 100 + 1e-6)
    count.textContent = n; bar.style.transform = `scaleX(${shown})`
    root.setAttribute('aria-valuenow', n)
    if (finished && shown >= 1 && now - born >= MIN_TIME) { finished(); finished = null; return }
    raf = requestAnimationFrame(tick)
  }
  raf = requestAnimationFrame(tick)

  function clouds(onOpen) {
    const gl = !reduce && canvas.getContext('webgl', {premultipliedAlpha: true, antialias: false})
    if (!gl) {
      onOpen()
      root.animate([{opacity: 1}, {opacity: 0}], {duration: reduce ? 400 : 900, easing: 'ease', fill: 'forwards'})
      return new Promise(done => setTimeout(done, reduce ? 400 : 900))
    }
    const shader = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s }
    const prog = gl.createProgram()
    gl.attachShader(prog, shader(gl.VERTEX_SHADER, VERT)); gl.attachShader(prog, shader(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog); gl.useProgram(prog)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
    const uRes = gl.getUniformLocation(prog, 'uRes'), uT = gl.getUniformLocation(prog, 'uT')
    gl.uniform1f(gl.getUniformLocation(prog, 'uSeed'), 17.3)   // a fixed seed: the same clouds on every visit
    // the clouds are soft, so they are drawn at reduced resolution and scaled up
    const size = () => {
      const k = Math.min(.75 * devicePixelRatio, 1100 / innerWidth)
      canvas.width = Math.round(innerWidth * k); canvas.height = Math.round(innerHeight * k)
      gl.viewport(0, 0, canvas.width, canvas.height); gl.uniform2f(uRes, canvas.width, canvas.height)
    }
    size(); addEventListener('resize', size)
    const draw = t => { gl.uniform1f(uT, t); gl.drawArrays(gl.TRIANGLES, 0, 3) }
    draw(0) // identical to the ink page, so the swap is invisible
    root.style.background = 'transparent'
    onOpen()
    return new Promise(done => {
      const t0 = performance.now()
      const step = now => {
        const u = Math.min(1, (now - t0) / PART)
        draw(.5 - .5 * Math.cos(Math.PI * u)) // eases out of the ink and lets the last wisps drift off
        if (u < 1) requestAnimationFrame(step)
        else { removeEventListener('resize', size); gl.getExtension('WEBGL_lose_context')?.loseContext(); done() }
      }
      requestAnimationFrame(step)
    })
  }

  return {
    // f: share of the first scene that has loaded, 0..1
    progress(f) { target = Math.max(target, Math.min(1, f)) },
    // call once everything is in place; onOpen fires as the clouds start to part
    async finish(onOpen) {
      target = 1
      await new Promise(done => { finished = done })
      cancelAnimationFrame(raf)
      await new Promise(done => setTimeout(done, HOLD))
      root.classList.add('open')
      await clouds(onOpen)
      root.remove()
    },
  }
}
