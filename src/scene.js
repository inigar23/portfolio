import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {createBook, ease, B, BW} from './world/book.js'
import {Spread} from './world/popup.js'
import {spreads as specs, assets} from './world/spreads.js'
import {createMeadow} from './world/meadow.js'
import {createButterfly} from './world/butterfly.js'

const mix = T.MathUtils.lerp
const tmp = new T.Vector3()
// the sun sits at this azimuth in the HDRI (measured from the file)
const HDRI_SUN = .2 * Math.PI
const ENV = .32 // overall strength of the HDRI light (1 = as first tuned)

export async function create(canvas, reduce, progress = () => {}) {
  const mobile = innerWidth < 800 || matchMedia('(pointer:coarse)').matches
  const renderer = new T.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'})
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  // keeps the painted colors honest while rolling off the highlights
  renderer.toneMapping = T.NeutralToneMapping
  renderer.toneMappingExposure = 1.0
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, 1.5, 240)

  // The sky dome lights everything softly; one directional sun adds the shadows.
  const sun = new T.DirectionalLight(0xa8c0ff, 2.6)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, {left: -6.4, right: 6.4, bottom: -4.6, top: 5.6, near: 1, far: 40})
  sun.shadow.mapSize.set(mobile ? 1024 : 4096, mobile ? 1024 : 4096)
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .01
  const fill = new T.HemisphereLight(0x5f78b8, 0x1a3a40, .18)
  scene.add(sun, sun.target, fill)

  const loader = new T.TextureLoader()
  const tex = async url => {
    const t = await loader.loadAsync(url)
    t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t
  }
  // the preloader counts the files of the opening scene: shared art, the light and the first spread
  let counting = true, done = 0
  const total = 4 + 2 + assets(1).length
  const count = job => counting ? job.then(x => { progress(++done / total); return x }) : job
  const [paper, cover, wings, hdr] = await Promise.all([count(tex('./art/paper.webp')), count(tex('./art/cover.webp')), count(tex('./art/butterfly.webp')),
    count(new HDRLoader().loadAsync('./env/spaichingen_hill.hdr').catch(() => null))])
  if (hdr) {
    hdr.mapping = T.EquirectangularReflectionMapping
    const pmrem = new T.PMREMGenerator(renderer)
    scene.environment = pmrem.fromEquirectangular(hdr).texture
    hdr.dispose(); pmrem.dispose()
  } else fill.intensity = 1.6
  const book = createBook(paper, cover); scene.add(book.root)
  const meadow = createMeadow(scene, mobile)
  const fly = createButterfly(scene, wings)

  const pages = {}, pop = {}, loading = {}
  function load(n) {
    if (n < 1 || n > 5 || !specs[n]) return Promise.resolve()
    return loading[n] ??= (async () => {
      const names = assets(n), dir = `./pop/s${n}/`
      const [L, R, ...imgs] = await Promise.all([dir + 'pageL.webp', dir + 'pageR.webp', ...names.map(k => dir + k + '.webp')].map(url => count(tex(url))))
      const map = {}; names.forEach((k, i) => { map[k] = imgs[i]; renderer.initTexture(imgs[i]) })
      renderer.initTexture(L); renderer.initTexture(R)
      pages[n] = {L, R}
      pop[n] = new Spread(specs[n], map, n); pop[n].group.visible = false
      book.root.add(pop[n].group)
    })()
  }
  await load(1)
  counting = false
  load(2)

  let w, h, r, portrait, pixelRatio
  function resize() {
    w = canvas.clientWidth; h = canvas.clientHeight; r = w / h; portrait = r <= 1
    pixelRatio = Math.min(devicePixelRatio, mobile ? 1.75 : 1.5, 2400 / w)
    renderer.setPixelRatio(pixelRatio); renderer.setSize(w, h, false); cam.aspect = r
  }
  resize(); window.addEventListener('resize', resize)

  const project = (v, el) => {
    tmp.copy(v).project(cam)
    el.style.left = ((1 + tmp.x) * 50) + '%'; el.style.top = ((1 - tmp.y) * 50) + '%'
  }
  const focus = new T.Vector3(), aim = new T.Vector3(), sunDir = new T.Vector3()
  let zoom = 0, renderCount = 0, current = 1

  function frame(state, elapsed, dt) {
    const p = state.progress, time = reduce ? 0 : elapsed, wind = reduce ? 0 : 1
    const open = ease(0, 1, p), intro = reduce ? 1 : ease(0, 2.6, elapsed)
    const st = book.update(p, pages, typeof state.hot === 'number' ? state.hot : null)

    // the one or two spreads caught between pages right now
    for (const n in pop) pop[n].group.visible = false
    for (const S of [st.A, st.B]) {
      if (!S) continue
      load(S.n)
      const d = pop[S.n]
      if (!d) continue
      const shut = d.update(st.P, S, time, state.hot, wind)
      d.group.visible = shut < .9995
    }
    current = Math.max(1, Math.round(p)); load(current + 1)

    // light walks from a fresh morning to the golden hour
    const day = ease(1, 5, p), gold = ease(3, 5, p)
    sunDir.set(-.62 - .2 * day, .42 - .12 * day, .5 - .1 * day).normalize()   // a low moon
    sun.target.position.set(mix(2, 0, open), 0, 0)
    sun.position.copy(sun.target.position).addScaledVector(sunDir, 16)
    sun.color.setRGB(.62 + .06 * gold, .76, 1)
    sun.intensity = 1.9 - .25 * gold
    fill.color.setRGB(.34 + .06 * gold, .44, .72)
    if (scene.environment) {
      // turn the dome so its bright side stays behind the sun, and let it dim toward evening
      scene.environmentRotation.y = HDRI_SUN - Math.atan2(sunDir.z, sunDir.x)
      scene.environmentIntensity = ENV * (1.45 - .15 * day - .3 * gold)
      fill.intensity = .3 + .1 * gold
    }

    // outer face of the front board, for the grass it lands on
    const rot = st.leftRot, off = st.tl + B
    meadow.update(time, p, {x: -Math.sin(rot) * off, y: st.yp + Math.cos(rot) * off, dx: Math.cos(rot), dy: Math.sin(rot)}, wind, sunDir)

    // camera: a little above the pages, settling lower as the book opens
    zoom = mix(zoom, state.zoomTo ? 1 : 0, reduce ? 1 : 1 - Math.exp(-dt * 5))
    const t = pop[current]?.targets[state.zoomTo]
    if (t) aim.copy(t.position)
    const elev = mix(portrait ? .8 : .66, portrait ? .52 : .335, open)
    cam.fov = portrait ? 44 : 36
    const tanH = Math.tan(cam.fov * Math.PI / 360) * r
    const coverFrac = portrait ? Math.min(.74, .56 / r) : Math.min(.34, .6 / r)
    const spreadFrac = portrait ? .93 : Math.min(.71, 1.16 / r)
    const need = mix(BW / coverFrac, (2 * BW + .5) / spreadFrac, open) * (1 + .1 * (1 - intro)) * (1 - zoom * .36)
    const dist = need / (2 * tanH)
    const yCenter = mix(portrait ? .6 : .615, portrait ? .64 : .665, open)
    focus.set(mix(BW / 2, 0, open), .3, 0).lerp(aim, zoom * .85)
    cam.position.set(focus.x + state.mouseX * .22 * wind, focus.y + dist * Math.sin(elev) + state.mouseY * .1 * wind, focus.z + dist * Math.cos(elev))
    cam.lookAt(focus)
    cam.setViewOffset(w, h, 0, (.5 - mix(yCenter, .56, zoom)) * h, w, h)
    cam.updateMatrixWorld()

    fly.update(time, dt, state, pop, cam, {w, h, reduce, elapsed})

    renderer.render(scene, cam)
    book.tabs.forEach((tab, k) => { tab.getWorldPosition(tmp); tmp.x += Math.sign(tmp.x) * .08; project(tmp.clone(), state.tabs[k]) })
    for (const pin of state.pins) {
      const anchor = pop[current]?.pinAt[pin.dataset.name]
      if (anchor) project(anchor.position, pin)
    }
    renderCount++
  }
  return {frame, load, ready: n => !specs[n] || !!pop[n],
    stats: () => ({calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, frames: renderCount, pixelRatio})}
}
