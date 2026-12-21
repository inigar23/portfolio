// The book: two bound assemblies and one turning leaf, all hinged on a single
// gutter line. Every pose is a pure function of reading progress.
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const W = 4.07      // page width, gutter to fore-edge
export const H = 2.255     // half page depth (head to tail is 2H)
export const BW = 4.2, BH = 2.34, B = .096   // cover boards
export const D = .03       // thickness one leaf adds to a stack
export const LEAF = .016   // visible card thickness of the turning leaf
export const X0 = -.02     // board edge relative to the gutter
export const FL = .12, FR = .12              // bound filler under the first and last page

const lerp = T.MathUtils.lerp
const ZAXIS = new T.Vector3(0, 0, 1)
export const ease = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }

// Stack thicknesses and resting tilt with the book open at spread n (0 = closed).
export function rest(n) {
  if (n === 0) return {tl: FL, tr: FR + 4 * D, yp: B + FR + 4 * D, tauL: 0, tauR: 0}
  const tl = FL + (n - 1) * D, tr = FR + (5 - n) * D
  return {tl, tr, yp: B + Math.max(tl, tr), tauL: Math.asin(Math.max(0, tr - tl) / W), tauR: Math.asin(Math.max(0, tl - tr) / W)}
}

// Reading progress 0..5 -> turn index k, turn fraction s and every hinge angle.
// The paper moves only inside this window of each turn, easing in and out.
// The still tenth at either end is when the butterfly lifts off and lands.
export const MOVE0 = .1, MOVE1 = .9
export function pose(p) {
  p = Math.min(5, Math.max(0, p))
  const k = Math.min(4, Math.floor(p)), s = p - k
  const a = rest(k), b = rest(k + 1), u = ease(MOVE0, MOVE1, s)
  const tl = k === 0 ? a.tl : lerp(a.tl, b.tl, u), tr = lerp(a.tr, b.tr, u)
  const tauL = lerp(a.tauL, b.tauL, u), tauR = lerp(a.tauR, b.tauR, u)
  const phi = lerp(-a.tauR, Math.PI + b.tauL, u)       // the moving body (cover or leaf)
  return {k, s, u, tl, tr, tauL, tauR, phi, yp: lerp(a.yp, b.yp, u)}
}

// Page frames of spread n lying fully open: a point on the gutter and, for
// each page, a unit vector from the gutter outward and the face normal.
export function restFrames(n) {
  const r = rest(n)
  return {P: new T.Vector3(0, r.yp, 0),
    uL: dir(Math.PI + r.tauL), nL: nor(Math.PI + r.tauL).negate(), uR: dir(-r.tauR), nR: nor(-r.tauR)}
}
// Everything that depends on reading progress alone: where the three bodies
// are and which spreads are caught between them. A is the spread folding shut
// on the left of the turning leaf, B the one opening on its right.
export function frames(p) {
  const s = pose(p)
  const moving = s.k > 0 && s.u > 0 && s.u < 1, landed = s.k > 0 && s.u >= 1
  const P = new T.Vector3(0, s.yp, 0)
  const leftRot = s.k === 0 ? s.phi : Math.PI + s.tauL
  const rightU = dir(-s.tauR), rightN = nor(-s.tauR)
  const bodyU = dir(s.phi), bodyN = nor(s.phi)
  const leftU = dir(Math.PI + s.tauL), leftN = nor(Math.PI + s.tauL).negate()
  const A = s.k > 0 && !landed ? {n: s.k, uL: leftU, nL: leftN, uR: bodyU, nR: bodyN} : null
  const B = s.k === 0 || moving || landed ? {n: s.k + 1, uL: landed ? leftU : bodyU, nL: landed ? leftN : bodyN.clone().negate(), uR: rightU, nR: rightN} : null
  return {...s, moving, landed, P, A, B, leftRot, rightRot: -s.tauR, leafRot: s.phi}
}

// The closed front cover: a point on its outer face and the face normal.
export function coverFrame(x, z) {
  const r = rest(0), phi = -r.tauR, off = FL + B + .018
  return {pos: new T.Vector3(0, r.yp, z).addScaledVector(dir(phi), x).addScaledVector(nor(phi), off), up: nor(phi), u: dir(phi)}
}

function dir(phi) { return new T.Vector3(Math.cos(phi), Math.sin(phi), 0) }
function nor(phi) { return new T.Vector3(-Math.sin(phi), Math.cos(phi), 0) }

function edgeTexture() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256
  const g = c.getContext('2d')
  g.fillStyle = '#f3e3c4'; g.fillRect(0, 0, 64, 256)
  let y = 0, seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  while (y < 256) {
    const t = 2 + rnd() * 5
    g.fillStyle = `rgba(${86 + rnd() * 40 | 0},${92 + rnd() * 40 | 0},${112 + rnd() * 30 | 0},${.16 + rnd() * .3})`
    g.fillRect(0, y, 64, 1)
    if (rnd() > .7) { g.fillStyle = 'rgba(214,224,244,.5)'; g.fillRect(0, y + 1, 64, 1) }
    y += t
  }
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4
  return tex
}

function linenTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256
  const g = c.getContext('2d'), img = g.createImageData(256, 256)
  let seed = 11
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
    const weave = ((x >> 1) + (y >> 1)) & 1 ? .06 : -.03
    const v = 1 + weave + (rnd() - .5) * .16 + .05 * Math.sin(y * .9) * Math.sin(x * .13)
    const i = (y * 256 + x) * 4
    img.data[i] = 20 * v; img.data[i + 1] = 34 * v; img.data[i + 2] = 82 * v; img.data[i + 3] = 255
  }
  g.putImageData(img, 0, 0)
  const tex = new T.CanvasTexture(c)
  tex.wrapS = tex.wrapT = T.RepeatWrapping; tex.repeat.set(9, 10); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8
  return tex
}

export function createBook(paper, cover) {
  const root = new T.Group()
  const linen = new T.MeshStandardMaterial({map: linenTexture(), roughness: .93})
  const edges = edgeTexture()
  const pageMat = () => new T.MeshStandardMaterial({map: paper, roughness: 1})

  // page quad lying in local XZ, X from the gutter outward. face=+1 looks along +Y.
  function pageQuad(face, leftArt) {
    const g = new T.PlaneGeometry(W, 2 * H, 8, 1)
    g.rotateX(face > 0 ? -Math.PI / 2 : Math.PI / 2); g.translate(W / 2, 0, 0)
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      if (leftArt) uv.setX(i, 1 - uv.getX(i))
      if (face < 0) uv.setY(i, 1 - uv.getY(i))          // keep the head of the page at -z
    }
    const m = new T.Mesh(g, pageMat()); m.receiveShadow = true
    return m
  }
  function block() {
    const g = new T.BoxGeometry(W, 1, 2 * H); g.translate(W / 2, -.5, 0)
    const m = new T.MeshStandardMaterial({map: edges.clone(), roughness: 1})
    const o = new T.Mesh(g, m); o.castShadow = o.receiveShadow = true
    o.userData.set = t => { o.scale.y = Math.max(.001, t); m.map.repeat.set(1, t * 6.5) }
    return o
  }
  function board() {
    const g = new RoundedBoxGeometry(BW, B, 2 * BH, 3, .022); g.translate(X0 + BW / 2, 0, 0)
    const o = new T.Mesh(g, linen); o.castShadow = o.receiveShadow = true
    return o
  }

  // Right assembly: back board, remaining leaves, the page we read on the right.
  const right = new T.Group(); root.add(right)
  const rBlock = block(), rBoard = board(), rPage = pageQuad(1, false)
  rPage.position.y = .0015; rBlock.position.y = -.001
  right.add(rBlock, rBoard, rPage)

  // Left assembly: front board, front filler and turned leaves. Local +Y points
  // away from the page face, so with rotation.z = 0 it rests closed on the right.
  const left = new T.Group(); root.add(left)
  const lBlock = block(), lBoard = board(), lPage = pageQuad(-1, true)
  lBlock.scale.y = 1; lBlock.geometry = lBlock.geometry.clone().translate(0, 1, 0)
  lPage.position.y = -.0015; lBlock.position.y = .001
  const jacket = new T.Mesh(new T.PlaneGeometry(BW - .1, 2 * BH - .1).rotateX(-Math.PI / 2).translate(X0 + BW / 2, 0, 0),
    new T.MeshStandardMaterial({map: cover, roughness: .82, metalness: 0}))
  jacket.material.onBeforeCompile = s => {
    // gold foil: tighten the highlight wherever the print is yellow
    s.fragmentShader = s.fragmentShader.replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      float foil = smoothstep(.14, .46, diffuseColor.r - diffuseColor.b);
      roughnessFactor = mix(.9, .36, foil);`).replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
      metalnessFactor = .35 * foil;`)
  }
  jacket.receiveShadow = true
  left.add(lBlock, lBoard, lPage, jacket)

  // The turning leaf: stiff card with a printed page on each face.
  const leaf = new T.Group(); root.add(leaf)
  const card = new T.Mesh(new T.BoxGeometry(W, LEAF, 2 * H).translate(W / 2, 0, 0), new T.MeshStandardMaterial({color: 0xf6ead2, roughness: 1}))
  card.castShadow = true
  const front = pageQuad(1, false), back = pageQuad(-1, true)
  front.position.y = LEAF / 2 + .0012; back.position.y = -LEAF / 2 - .0012
  leaf.add(card, front, back)

  // Spine: a strip of cloth that follows the two board edges.
  const SEG = 14
  const spineGeo = new T.BufferGeometry()
  const spinePos = new T.BufferAttribute(new Float32Array((SEG + 1) * 4 * 3), 3)
  spineGeo.setAttribute('position', spinePos)
  const idx = []
  for (let i = 0; i < SEG; i++) {
    const a = i * 4, b = a + 4
    idx.push(a, b, a + 1, a + 1, b, b + 1,  a + 2, a + 3, b + 2, a + 3, b + 3, b + 2,
             a, a + 2, b, a + 2, b + 2, b,  a + 1, b + 1, a + 3, a + 3, b + 1, b + 3)
  }
  spineGeo.setIndex(idx)
  const spine = new T.Mesh(spineGeo, new T.MeshStandardMaterial({color: 0x182a5c, roughness: .95, side: T.DoubleSide}))
  spine.castShadow = true; spine.frustumCulled = false; root.add(spine)

  // Five index tabs, each glued to its own leaf.
  const tabColors = [0xf0626c, 0x4aa5e6, 0x59c08a, 0xf5c53c, 0xf48a5a]
  const tabs = tabColors.map((color, i) => {
    const g = new RoundedBoxGeometry(.42, .014, .46, 2, .006)
    const o = new T.Mesh(g, new T.MeshStandardMaterial({color, roughness: .8}))
    o.castShadow = true; o.userData = {z: -1.62 + i * .8, out: 0}
    root.add(o); return o
  })

  const P = new T.Vector3(), state = {}
  const q = new T.Vector3(), tA = new T.Vector3(), tB = new T.Vector3()

  // pages: array [1..5] of {L, R} textures (may be undefined while loading)
  function update(p, pages, hot) {
    const s = frames(p), {moving, landed} = s
    Object.assign(state, s)
    P.copy(s.P)
    right.position.copy(P); right.rotation.z = s.rightRot
    left.position.copy(P); left.rotation.z = s.leftRot
    leaf.position.copy(P); leaf.rotation.z = s.leafRot
    leaf.visible = moving
    rBlock.userData.set(s.tr); rBoard.position.y = -s.tr - B / 2
    lBlock.scale.y = Math.max(.001, s.tl); lBlock.material.map.repeat.set(1, s.tl * 6.5)
    lBoard.position.y = s.tl + B / 2; jacket.position.y = s.tl + B + .0015
    // which print lies where
    const nL = s.k === 0 ? 1 : landed ? s.k + 1 : s.k
    const nR = s.k === 0 ? 1 : (moving || landed) ? s.k + 1 : s.k
    const set = (mesh, n, side) => { const t = pages[n]?.[side] || paper; if (mesh.material.map !== t) { mesh.material.map = t; mesh.material.needsUpdate = true } }
    set(lPage, nL, 'L'); set(rPage, nR, 'R')
    if (moving) { set(front, s.k, 'R'); set(back, s.k + 1, 'L') }
    state.P = P

    // spine between the two board edges
    const a0 = q.set(X0, -s.tr - B / 2, 0).applyAxisAngle(ZAXIS, right.rotation.z).add(P).clone()
    const b0 = q.set(X0, s.tl + B / 2, 0).applyAxisAngle(ZAXIS, left.rotation.z).add(P).clone()
    const dist = a0.distanceTo(b0), m = Math.max(.05, dist * .5)
    tA.copy(dir(right.rotation.z)).multiplyScalar(-m).add(a0)
    tB.copy(dir(left.rotation.z)).multiplyScalar(-m).add(b0)
    const curve = new T.CubicBezierCurve3(a0, tA.clone(), tB.clone(), b0)
    for (let i = 0; i <= SEG; i++) {
      const pt = curve.getPoint(i / SEG), tan = curve.getTangent(i / SEG)
      const nx = -tan.y, ny = tan.x, h = B * .46
      for (let j = 0; j < 4; j++) {
        const zz = j % 2 ? BH - .005 : -BH + .005, sgn = j < 2 ? 1 : -1
        spinePos.setXYZ(i * 4 + j, pt.x + nx * h * sgn, pt.y + ny * h * sgn, zz)
      }
    }
    spinePos.needsUpdate = true; spineGeo.computeVertexNormals()

    // tabs ride on their leaves
    const turned = s.k === 0 ? 0 : landed ? s.k : s.k - 1          // leaves resting on the left
    const firstRight = moving || landed ? s.k + 1 : Math.max(1, s.k)
    tabs.forEach((tab, i) => {
      const n = i + 1
      const target = (hot === n ? .13 : 0) + (p === n ? .07 : 0)
      tab.userData.out = lerp(tab.userData.out, target, .18)
      let host, y
      if (moving && n === s.k) { host = leaf; y = 0 }
      else if (n <= turned) { host = left; y = (turned - n) * D + D * .5 }
      else { host = right; y = -(n - firstRight) * D - D * .5 }
      if (tab.parent !== host) host.add(tab)
      tab.position.set(W + .1 + tab.userData.out, y, tab.userData.z)
    })
    return state
  }
  return {root, update, state, tabs, parts: {left, right, leaf, jacket}}
}
