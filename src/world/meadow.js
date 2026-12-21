// The hilltop: real terrain, instanced grass with wind, wildflowers and a sky
// shader. Nothing grows inside the footprint of the book, and blades under the
// opening cover are pressed down by the board itself.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {BW, BH} from './book.js'

const rng = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647
const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }

// Height of the hill. Flat under the book, rounding away behind it.
export function ground(x, z) {
  const back = Math.max(0, -z - 2.2), front = Math.max(0, z - 2.6), side = Math.max(0, Math.abs(x) - 5)
  const away = smooth(.3, 2.5, Math.max(Math.abs(x) - 4.4, Math.abs(z) - 2.4))
  const roll = (.09 * Math.sin(x * .46 + 1.3) * Math.cos(z * .33 - .4) + .05 * Math.sin(x * 1.1 - z * .7)) * away
  return -.043 * back * back - .012 * front * front - .006 * side * side + roll
}

// tallest thing that may grow at (x, z) in front of the book without hiding its pages
const sightline = (x, z) => .2 + .27 * (z - BH) + 1.2 * smooth(BW - .2, BW + 1.6, Math.abs(x))

// signed distance to the rectangle the shut book covers (and the open one)
const rectDist = (x, z, x0, x1) => Math.max(Math.max(x0 - x, x - x1), Math.abs(z) - BH)

const NOISE = `
float hash(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++){ s += a * vnoise(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
`

export function createMeadow(scene, mobile) {
  const U = {
    uTime: {value: 0}, uWind: {value: 1},
    uCover: {value: new T.Vector4(0, 9, 1, 0)},        // a point on the outer face of the front board and its direction
    uOpen: {value: 0},
    uSun: {value: new T.Vector3(-.5, .7, .5).normalize()},
    uHaze: {value: new T.Color(0x1b2c52)},
    uMoon: {value: new T.Vector3(-.34, -.08, -.9).normalize()},
    uWarm: {value: 0},
  }

  // ---------- terrain ----------
  const tg = new T.PlaneGeometry(70, 44, 140, 88); tg.rotateX(-Math.PI / 2)
  const tp = tg.attributes.position
  for (let i = 0; i < tp.count; i++) tp.setY(i, ground(tp.getX(i), tp.getZ(i)) - .012)
  tg.computeVertexNormals()
  const soil = new T.MeshStandardMaterial({color: 0x5f8f2a, roughness: 1, metalness: 0})
  soil.onBeforeCompile = s => {
    Object.assign(s.uniforms, U)
    s.vertexShader = 'varying vec3 wp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n wp = position;')
    s.fragmentShader = 'varying vec3 wp; uniform vec3 uHaze; uniform float uTime, uWarm;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `float n = fbm(wp.xz * 1.7), m = vnoise(wp.xz * 9.);
        diffuseColor.rgb = mix(vec3(.03, .085, .09), vec3(.09, .19, .19), n) * (.8 + .3 * m);
        diffuseColor.rgb *= .78 + .22 * smoothstep(.3, .62, fbm(wp.xz * .16 + vec2(uTime * .02, 0.)));
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.9, 1., 1.2), uWarm);`)
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, smoothstep(8., 24., length(wp.xz - vec2(0., 11.))) * .85);`)
  }
  const terrain = new T.Mesh(tg, soil); terrain.receiveShadow = true; scene.add(terrain)

  // ---------- grass ----------
  const COUNT = mobile ? 42000 : 150000
  const blade = new T.PlaneGeometry(1, 1, 1, 4); blade.translate(0, .5, 0)
  const geo = new T.InstancedBufferGeometry()
  geo.index = blade.index; geo.setAttribute('position', blade.attributes.position); geo.setAttribute('uv', blade.attributes.uv)
  const iPos = new Float32Array(COUNT * 3), iParm = new Float32Array(COUNT * 4), iTint = new Float32Array(COUNT * 3)
  const rand = rng(90210)
  const tints = [[.3, .5, .3], [.36, .58, .36], [.25, .44, .3], [.32, .54, .34], [.42, .62, .42], [.27, .47, .32]].map(c => new T.Color(...c))
  let n = 0
  while (n < COUNT) {
    // denser toward the reader, sparser over the far shoulder of the hill
    const z = -8.5 + 18.5 * Math.pow(rand(), .8), x = (rand() - .5) * (30 + (7 - z) * .6)
    const dShut = rectDist(x, z, -.24, BW + .1)
    if (dShut < .05) continue                          // under the back board or the spine
    const patch = .55 + .9 * Math.pow(.5 + .5 * Math.sin(x * .7 + Math.sin(z * .9) * 1.3) * Math.cos(z * .6 + x * .21), 1.5)
    // trampled close to the book, taller in front where it may lap over the board
    const reach = z > BH ? smooth(.0, .55, dShut) * .75 + .25 : smooth(.05, .9, dShut)
    let h = (.26 + rand() * rand() * .62) * patch * (.3 + .7 * reach)
    if (z > 3.2) h *= 1 + (z - 3.2) * .34               // foreground blades rise into frame
    // straight in front of the book the lawn stays low enough that the camera
    // sees the fore-edge and the pages over it; only tips lap the board
    if (z > BH) h = Math.min(h, sightline(x, z) * (.75 + .5 * rand()))
    // beside the fore-edge the index tabs stick out: nothing may reach up to them
    if (x > 0 && Math.abs(z) < BH && dShut < .7) h = Math.min(h, .09 + .45 * Math.max(0, dShut - .14))
    iPos[n * 3] = x; iPos[n * 3 + 1] = ground(x, z) - .01; iPos[n * 3 + 2] = z
    iParm[n * 4] = h; iParm[n * 4 + 1] = (.035 + rand() * .045) * (1 + Math.max(0, -z - 1) * .05)
    iParm[n * 4 + 2] = rand() * 6.283
    iParm[n * 4 + 3] = (rand() - .3) * .5
    const c = tints[(rand() * 6) | 0], v = .82 + rand() * .32
    iTint[n * 3] = c.r * v; iTint[n * 3 + 1] = c.g * v; iTint[n * 3 + 2] = c.b * v
    n++
  }
  geo.setAttribute('iPos', new T.InstancedBufferAttribute(iPos, 3))
  geo.setAttribute('iParm', new T.InstancedBufferAttribute(iParm, 4))
  geo.setAttribute('iTint', new T.InstancedBufferAttribute(iTint, 3))
  geo.instanceCount = COUNT
  const gm = new T.MeshStandardMaterial({side: T.DoubleSide, roughness: 1, metalness: 0})
  gm.onBeforeCompile = s => {
    Object.assign(s.uniforms, U)
    s.vertexShader = `attribute vec3 iPos; attribute vec4 iParm; attribute vec3 iTint;
      uniform float uTime, uWind, uOpen; uniform vec4 uCover;
      varying vec3 gTint; varying float gT; varying vec3 gWorld;
      const float BWd = ${BW.toFixed(3)}, BHd = ${BH.toFixed(3)};
      ` + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
      .replace('#include <begin_vertex>', `
        float t = position.y, hgt = iParm.x;
        vec2 face = vec2(cos(iParm.z), sin(iParm.z)), lean = vec2(-face.y, face.x) * iParm.w;
        float gust = .5 + .5 * sin(iPos.x * .21 + uTime * .5 + iPos.z * .09);
        float w = sin(iPos.x * .6 + iPos.z * .4 + uTime * 1.35) * .6 + sin(iPos.x * 1.9 - iPos.z * 1.3 + uTime * 2.4 + iParm.z) * .22;
        vec2 wind = vec2(.9, .3) * w * (.18 + .5 * gust) * uWind;
        // the front board: blades may not rise above its outer face
        float room = 1.;
        if (abs(iPos.z) < BHd + .12 && abs(uCover.z) > .02) {
          float along = (iPos.x - uCover.x) / uCover.z;
          if (along > -.08 && along < BWd + .1) room = clamp((uCover.y + along * uCover.w - iPos.y - .012) / hgt, .0, 1.);
        }
        // tabs and the board edge need a little clearance on the left once the book is open
        float dl = max(max(-BWd - .1 - iPos.x, iPos.x + .2), abs(iPos.z) - BHd);
        room = min(room, mix(1., .18 + .82 * smoothstep(.15, 1.1, dl), uOpen * step(iPos.x, 0.) * step(abs(iPos.z), BHd)));
        vec2 off = (lean + wind) * hgt * t * t;
        off += normalize(vec2(-1., sign(iPos.z) * .35)) * (1. - room) * hgt * t * .8;   // pressed blades splay outward
        vec3 transformed = iPos;
        transformed.xz += face * position.x * iParm.y * (1. - pow(t, 1.6) * .94) + off;
        transformed.y += t * hgt * room * (1. - .35 * dot(lean + wind, lean + wind) * t);
        gTint = iTint; gT = t; gWorld = transformed;`)
    s.fragmentShader = 'varying vec3 gTint; varying float gT; varying vec3 gWorld; uniform vec3 uHaze; uniform float uTime, uWarm, uOpen;\n' + NOISE + s.fragmentShader
      .replace('#include <color_fragment>', `
        vec3 root = gTint * vec3(.24, .42, .5), tip = gTint * vec3(.7, 1., 1.25) + vec3(.07, .13, .2) * pow(gT, 2.6);   // dark blue-green, silver on the tips
        diffuseColor.rgb = mix(root, tip, pow(gT, 1.25));
        diffuseColor.rgb *= .76 + .24 * smoothstep(.3, .62, fbm(gWorld.xz * .16 + vec2(uTime * .02, 0.)));   // cloud shadow drifting by
        // soft contact shade where the meadow meets the book
        float xl = mix(-.24, -${(BW + .12).toFixed(2)}, uOpen);
        float d = max(max(xl - gWorld.x, gWorld.x - ${(BW + .12).toFixed(2)}), abs(gWorld.z) - ${BH.toFixed(2)});
        diffuseColor.rgb *= .6 + .4 * smoothstep(-.05, .6, d + gT * .22);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.9, 1., 1.2), uWarm);`)
      .replace('#include <tonemapping_fragment>', `#include <tonemapping_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uHaze, smoothstep(8., 24., length(gWorld.xz - vec2(0., 11.))) * .85);`)
  }
  const lawn = new T.Mesh(geo, gm); lawn.frustumCulled = false; lawn.receiveShadow = true; scene.add(lawn)

  // ---------- wildflowers ----------
  const tinted = (g, hex) => {
    const c = new T.Color(hex), a = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < a.length; i += 3) { a[i] = c.r; a[i + 1] = c.g; a[i + 2] = c.b }
    g.setAttribute('color', new T.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g
  }
  const stem = (h, r = .011) => tinted(new T.CylinderGeometry(r * .7, r, h, 5, 1).translate(0, h / 2, 0), 0x234f46)
  function daisy() {
    const parts = [stem(1)]
    for (let i = 0; i < 13; i++) {
      const p = new T.SphereGeometry(1, 6, 4); p.scale(.105, .012, .036); p.translate(.115, 0, 0)
      p.rotateZ(.22); p.rotateY(i / 13 * 6.283); p.translate(0, 1, 0)
      parts.push(tinted(p, i % 2 ? 0xc7d2e8 : 0xaab8d2))
    }
    parts.push(tinted(new T.SphereGeometry(.058, 8, 5).scale(1, .55, 1).translate(0, 1.012, 0), 0xb9913f))
    return mergeGeometries(parts)
  }
  function buttercup() {
    const parts = [stem(1, .008)]
    for (let i = 0; i < 5; i++) {
      const p = new T.SphereGeometry(1, 6, 4); p.scale(.06, .012, .052); p.translate(.058, 0, 0)
      p.rotateZ(.55); p.rotateY(i / 5 * 6.283); p.translate(0, 1, 0)
      parts.push(tinted(p, 0xa79a52))
    }
    parts.push(tinted(new T.SphereGeometry(.022, 6, 4).translate(0, 1.012, 0), 0x8c7430))
    return mergeGeometries(parts)
  }
  function clover() {
    const parts = [stem(1, .009), tinted(new T.IcosahedronGeometry(.075, 1).scale(1, 1.12, 1).translate(0, 1.05, 0), 0x8f6a96)]
    for (let i = 0; i < 3; i++) {
      const l = new T.SphereGeometry(1, 7, 4); l.scale(.075, .008, .062); l.translate(.085, 0, 0)
      l.rotateY(i / 3 * 6.283 + .4); l.translate(.06, .42, .03)
      parts.push(tinted(l, 0x2b6656))
    }
    return mergeGeometries(parts)
  }
  function dandelion() {
    return mergeGeometries([stem(1, .01), tinted(new T.IcosahedronGeometry(.085, 1).scale(1, .62, 1).translate(0, 1.02, 0), 0xa99245)])
  }
  function seedhead() {
    const parts = [stem(1, .007)]
    for (let i = 0; i < 6; i++) parts.push(tinted(new T.SphereGeometry(1, 5, 3).scale(.016, .05, .016).translate((i % 2 ? .02 : -.02), .76 + i * .045, 0), 0x7f8a86))
    return mergeGeometries(parts)
  }
  const fm = new T.MeshStandardMaterial({vertexColors: true, roughness: 1, metalness: 0})
  fm.onBeforeCompile = s => {
    Object.assign(s.uniforms, U)
    s.vertexShader = 'uniform float uTime, uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 base = instanceMatrix[3].xyz;
      float sw = sin(base.x * .6 + base.z * .4 + uTime * 1.35) * .6 + sin(base.x * 1.9 - base.z * 1.3 + uTime * 2.1) * .25;
      transformed.x += sw * position.y * position.y * .07 * uWind;
      transformed.z += sw * position.y * position.y * .025 * uWind;`)
  }
  const kinds = [[daisy(), mobile ? 90 : 230, .34, .62], [buttercup(), mobile ? 70 : 190, .24, .44], [clover(), mobile ? 50 : 130, .18, .3],
    [dandelion(), mobile ? 30 : 70, .26, .46], [seedhead(), mobile ? 60 : 180, .7, 1.25]]
  const dummy = new T.Object3D(), fr = rng(4711)
  kinds.forEach(([g, count, h0, h1], ki) => {
    const mesh = new T.InstancedMesh(g, fm, count)
    let i = 0, guard = 0
    while (i < count && guard++ < count * 60) {
      // loose drifts of each species
      const cx = (fr() - .5) * 26, cz = -5.5 + fr() * 10.5
      const members = 1 + (fr() * 5 | 0)
      for (let m = 0; m < members && i < count; m++) {
        const x = cx + (fr() - .5) * 1.6, z = cz + (fr() - .5) * 1.2
        if (rectDist(x, z, -BW - .1, BW + .1) < (ki === 4 ? 1.1 : .75)) continue      // never inside the reach of the cover or the tabs
        const h = (h0 + fr() * (h1 - h0)) * (z > 3.2 ? 1 + (z - 3.2) * .3 : 1)
        if (z > BH && h > sightline(x, z) * 1.25) continue
        dummy.position.set(x, ground(x, z) - .02, z)
        dummy.rotation.set((fr() - .5) * .25, fr() * 6.283, (fr() - .5) * .25)
        const s = .8 + fr() * .5
        dummy.scale.set(s, h, s); dummy.updateMatrix(); mesh.setMatrixAt(i++, dummy.matrix)
      }
    }
    mesh.count = i; mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false
    scene.add(mesh)
  })

  // ---------- pollen ----------
  const PN = mobile ? 24 : 70, seeds = new Float32Array(PN * 3)
  for (let i = 0; i < PN * 3; i++) seeds[i] = fr()
  const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array(PN * 3), 3))
  // fireflies: soft warm points, each with its own slow pulse; only some are lit at a time
  pg.setAttribute('aSeed', new T.BufferAttribute(Float32Array.from({length: PN}, (_, k) => seeds[k * 3 + 2] * 6.283 + k), 1))
  const pollen = new T.Points(pg, new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {uTime: U.uTime, uPx: {value: 1}},
    vertexShader: `attribute float aSeed; uniform float uTime; varying float vGlow;
      void main(){
        vec4 mv = modelViewMatrix * vec4(position, 1.);
        float pulse = smoothstep(.2, .95, .5 + .5 * sin(uTime * (.5 + .25 * fract(aSeed)) + aSeed * 7.));
        vGlow = pulse * step(.35, fract(aSeed * 1.7));
        gl_PointSize = (2. + 7. * pulse) * 28. / -mv.z; gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `varying float vGlow;
      void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = pow(max(1. - d, 0.), 2.2) * vGlow;
        gl_FragColor = vec4(vec3(1., .78, .4) * a * 1.1, a); }`,
  }))
  pollen.frustumCulled = false; scene.add(pollen)

  // ---------- sky ----------
  const sky = new T.Mesh(new T.SphereGeometry(90, 32, 20), new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, fog: false,
    uniforms: {...U, uZenith: {value: new T.Color(0x050c26)}, uHorizon: {value: new T.Color(0x1a2f58)}, uCloudLit: {value: new T.Color(0x4d6188)},
      uCloudShade: {value: new T.Color(0x121c38)}},
    vertexShader: 'varying vec3 dir; void main(){ dir = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); gl_Position.z = gl_Position.w; }',
    fragmentShader: `varying vec3 dir; uniform vec3 uMoon, uSun, uZenith, uHorizon, uCloudLit, uCloudShade; uniform float uTime, uWarm;
      ${NOISE}
      float cover(vec2 p){ return fbm(p + .35 * vec2(fbm(p * 1.7 + 3.), fbm(p * 1.7 - 5.))); }
      void main(){
        vec3 d = normalize(dir);
        float e = d.y + .29;                                       // the hill hides everything below this
        float up = clamp(e / 1.1, 0., 1.);
        vec3 col = mix(uHorizon, uZenith, pow(up, .62));
        float s = max(dot(d, uMoon), 0.);
        // the moon: a soft disc inside a wide cool glow
        col += vec3(.45, .58, .9) * (pow(s, 5.) * .1 + pow(s, 60.) * .22 + pow(s, 700.) * .55);
        col = mix(col, uHorizon * vec3(.9, 1., 1.1), exp(-max(e, 0.) * 9.) * .5);
        // faint stars on a cell grid over the sphere, twinkling slowly, thinning toward the hill
        vec3 sp = d * 62.; vec3 id = floor(sp), fr = fract(sp) - .5;
        float h1 = fract(sin(dot(id, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
        float h2 = fract(h1 * 91.7);
        float star = step(.93, h1) * smoothstep(.2, 0., length(fr + (vec3(h2, fract(h2 * 7.3), fract(h2 * 3.1)) - .5) * .5));
        col += vec3(.8, .86, 1.) * star * (.45 + .4 * sin(uTime * (.6 + h2) + h1 * 50.)) * smoothstep(.1, .5, e) * .8;
        // cumulus on a flat layer far above, seen in true perspective
        vec2 p = d.xz / max(e, .05);
        for (int layer = 0; layer < 2; layer++) {
          float scale = layer == 0 ? .52 : 1.15, speed = layer == 0 ? .008 : .017;
          vec2 q = p * scale + vec2(uTime * speed + float(layer) * 7.3, float(layer) * 3.1);
          float keep = smoothstep(.02, .55, abs(d.x) * 1.25 + max(0., .38 - e)) ;   // leave open sky above the book for the type
          float c = cover(q), edge = .6 - .12 * keep - float(layer) * .03;
          float dens = smoothstep(edge, edge + .2, c) * smoothstep(.12, .42, e) * (layer == 0 ? 1. : .55);
          float lit = clamp(1.15 - (cover(q + uMoon.xz * .14) - c) * 3.2 - dens * .28, 0., 1.);
          vec3 cc = mix(uCloudShade, uCloudLit, lit) * (1. + .6 * pow(s, 12.));
          col = mix(col, cc, dens * (.55 + .4 * keep));
        }
        col = mix(col, vec3(.9, .94, 1.), smoothstep(.99965, .9998, s) * .92);   // the moon sits in front of the thin cloud
        gl_FragColor = vec4(col, 1.);
        #include <colorspace_fragment>
      }`,
  }))
  sky.renderOrder = -10; sky.frustumCulled = false; scene.add(sky)

  const day = [
    // zenith, horizon, cloud shade, haze, warmth of the land
    [0x050c26, 0x1a2f58, 0x121c38, 0x172a50, 0],     // early night, moon high
    [0x040b22, 0x172a52, 0x101a34, 0x15264a, 0],     // deep night
    [0x060c28, 0x1b2d56, 0x131c3a, 0x172a50, .1],    // the moon sinks
    [0x070c2a, 0x1d2b53, 0x151b3c, 0x182a4e, .2],    // a violet hour
    [0x090f2e, 0x202e56, 0x171c3c, 0x1a2b50, .3],    // last of the night
  ].map(r => [...r.slice(0, 4).map(h => new T.Color(h)), r[4]])
  const lit = [0x4d6188, 0x475a82, 0x465580, 0x4a5782, 0x4f5a86].map(h => new T.Color(h))

  return {
    uniforms: U,
    // p: reading progress, cover: {x, y, dx, dy} outer face of the front board in world space
    update(time, p, cover, wind, sunDir) {
      U.uTime.value = time; U.uWind.value = wind
      U.uCover.value.set(cover.x, cover.y, cover.dx, cover.dy)
      U.uOpen.value = smooth(.55, 1, p)
      U.uSun.value.copy(sunDir)
      U.uMoon.value.set(-.34 + .12 * Math.min(1, Math.max(0, p - 1) / 4), -.08 + .03 * Math.min(1, Math.max(0, p - 1) / 4), -.9).normalize()
      const f = Math.min(3.999, Math.max(0, p - 1)), i = Math.floor(f), u = f - i
      const A = day[i], B = day[i + 1], m = sky.material.uniforms
      m.uZenith.value.lerpColors(A[0], B[0], u); m.uHorizon.value.lerpColors(A[1], B[1], u)
      m.uCloudShade.value.lerpColors(A[2], B[2], u); U.uHaze.value.lerpColors(A[3], B[3], u)
      m.uCloudLit.value.lerpColors(lit[i], lit[i + 1], u)
      U.uWarm.value = A[4] + (B[4] - A[4]) * u
      const a = pg.attributes.position
      for (let k = 0; k < PN; k++) {
        const u0 = seeds[k * 3] * 22 + time * (.12 + seeds[k * 3 + 1] * .1)
        a.setXYZ(k, (u0 % 22) - 11, .7 + seeds[k * 3 + 1] * 3.2 + .25 * Math.sin(u0 * 1.3 + k), k % 4 ? 3.1 + seeds[k * 3 + 2] * 4.2 : -3.2 - seeds[k * 3 + 2] * 3.5)
      }
      a.needsUpdate = true
    },
  }
}
