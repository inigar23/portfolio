// Paper engineering. Every standing piece is a rigid card whose foot is glued
// along a line at angle ALPHA to the gutter. Pieces that span the gutter are
// V-folds; pieces on one page are parallel folds linked to the same family.
// For two pages meeting at the gutter, all cards share one direction c in which
// they stand up, so a card is simply its foot line extruded along c:
//
//   point(a, t) = gutter + u_side * |a| sin(ALPHA) + z * (z0 + |a| cos(ALPHA)) + c * t
//
// c depends only on the angle between the pages. Nothing stretches, parallel
// cards never meet, and with the book shut every card lies inside the page.
import * as T from 'three'
import maskData from './masks.json' with {type: 'json'}

export const ALPHA = 74 * Math.PI / 180
const SA = Math.sin(ALPHA), CA = Math.cos(ALPHA)
const Z = new T.Vector3(0, 0, 1)
const tmp = new T.Vector3(), tmp2 = new T.Vector3()
const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }

// ---- die-line masks: which cells of a card are paper (row 0 is the foot) ----
const N = maskData.n
function readMask(n, img) {
  const hex = maskData.cards[n]?.[img]
  const rows = []
  for (let r = 0; r < N; r++) {
    const v = hex ? parseInt(hex.slice(r * 10, r * 10 + 10), 16) : 2 ** N - 1, row = new Uint8Array(N)
    for (let c = 0; c < N; c++) row[c] = Math.floor(v / 2 ** (N - 1 - c)) % 2
    rows.push(row)
  }
  const cell = x => Math.min(N - 1, Math.max(0, Math.floor(x * N)))
  // the die line itself, finer than the grid: height of the cut at each of M columns
  const M = maskData.m, line = maskData.tops[n]?.[img], tops = new Float32Array(M).fill(1)
  if (line) for (let i = 0; i < M; i++) tops[i] = +line.slice(i * 3, i * 3 + 3) / 999
  const col = x => Math.min(M - 1, Math.max(0, Math.floor(x * M)))
  return {
    // paper anywhere within the box (u ± du, v ± dv)?
    near(u, v, du, dv) {
      if (u < -du || u > 1 + du || v < -dv || v > 1 + dv) return false
      for (let r = cell(v - dv); r <= cell(v + dv); r++) for (let c = cell(u - du); c <= cell(u + du); c++) if (rows[r][c]) return true
      return false
    },
    // height (0..1) of the die line at column u, and the highest it gets within u ± du
    top: u => u < 0 || u > 1 ? 0 : tops[col(u)],
    topMax(u, du) { let t = 0; if (u + du < 0 || u - du > 1) return 0; for (let c = col(u - du); c <= col(u + du); c++) t = Math.max(t, tops[c]); return t },
    foot: () => rows[0],
    at: (u, v) => u >= 0 && u <= 1 && v >= 0 && v <= 1 && rows[cell(v)][cell(u)] === 1,
  }
}

// F = {uL, nL, uR, nR}: unit vectors of the two pages (u from the gutter outward,
// n out of the printed face). Solves the directions every card of the spread shares.
export function solve(F, out = {}) {
  const b = (out.b ??= new T.Vector3()).copy(F.uL).add(F.uR)
  out.shut = Math.min(1, b.length() / 2)                  // 0 lying open, 1 closed
  b.add(F.nL).add(F.nR).normalize()                       // bisector of the fold, valid at both ends
  out.c = (out.c ??= new T.Vector3()).copy(b).multiplyScalar(CA).addScaledVector(Z, -SA * out.shut).normalize()
  out.hL = (out.hL ??= new T.Vector3()).copy(F.uL).multiplyScalar(SA).addScaledVector(Z, CA)     // foot directions
  out.hR = (out.hR ??= new T.Vector3()).copy(F.uR).multiplyScalar(SA).addScaledVector(Z, CA)
  out.nPL = (out.nPL ??= new T.Vector3()).copy(out.hL).negate().cross(out.c).normalize()        // plate normals, toward the reader
  out.nPR = (out.nPR ??= new T.Vector3()).copy(out.hR).cross(out.c).normalize()
  out.nMid = (out.nMid ??= new T.Vector3()).copy(out.nPL).add(out.nPR).normalize()
  return out
}

const paperBack = new T.Color(0xf4ead4)
const clockTime = {value: 0}
function cardMaterial(map, p, rank) {
  const m = new T.MeshStandardMaterial({map, alphaTest: .5, side: T.DoubleSide, roughness: 1, metalness: 0})
  m.alphaToCoverage = true
  // folded flat, cards share a plane: order them in depth instead of pushing them through the facing page
  m.polygonOffset = true; m.polygonOffsetUnits = -6 * (rank + 1)
  const aspect = map.image.width / map.image.height
  m.onBeforeCompile = s => {
    s.uniforms.paperBack = {value: paperBack}
    s.uniforms.uClock = clockTime
    s.uniforms.uDial = {value: new T.Vector4(...(p.clock || [0, 0, 0]), aspect)}
    s.fragmentShader = `uniform vec3 paperBack; uniform float uClock; uniform vec4 uDial;
      float hand(vec2 q, float ang, float len, float wid){ vec2 d = vec2(sin(ang), cos(ang)); float t = clamp(dot(q, d), -.12 * len, len); return 1. - smoothstep(wid * .6, wid, length(q - d * t)); }
      ` + s.fragmentShader.replace('#include <map_fragment>', `
      vec2 muv = vMapUv;
      ${p.water ? `{ // painted water keeps falling: only blue-green pixels drift
        vec4 base = texture2D(map, muv);
        float wet = smoothstep(.03, .16, base.b - base.r) * smoothstep(.5, .9, base.a);
        float rip = sin(muv.x * 90. + sin(muv.y * 34. + uClock * 2.4) * 1.4);
        muv.y += wet * (.012 * sin(muv.y * 46. + uClock * 4.2 + muv.x * 21.) + .004 * rip);
        muv.x += wet * .0025 * rip;
      }` : ''}
      vec4 sampledDiffuseColor = texture2D(map, muv);
      diffuseColor *= sampledDiffuseColor;
      ${p.clock ? `{ vec2 q = (vMapUv - uDial.xy) * vec2(uDial.w, 1.);
        float ink = max(hand(q, uClock * .105, uDial.z * .8, uDial.z * .11), hand(q, uClock * .00875 + 5.2, uDial.z * .55, uDial.z * .15));
        ink = max(ink, 1. - smoothstep(uDial.z * .1, uDial.z * .16, length(q)));
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.2, .12, .09), ink); }` : ''}
      if (!gl_FrontFacing) diffuseColor.rgb = paperBack * (.93 + .07 * diffuseColor.g);`)
  }
  m.customProgramCacheKey = () => 'card' + (p.water ? 'w' : '') + (p.clock ? 'c' : '')
  return m
}
const stemMaterial = new T.MeshStandardMaterial({color: 0xf1e6cf, roughness: 1, side: T.DoubleSide})

// soft dark line where a card meets the page, cut to the card's own foot
function contactTexture(mask) {
  if (typeof document === 'undefined') return null
  const c = document.createElement('canvas'); c.width = N * 4; c.height = 16
  const g = c.getContext('2d'), foot = mask.foot()
  const fade = g.createLinearGradient(0, 0, 0, 16)
  fade.addColorStop(0, '#000'); fade.addColorStop(.5, '#fff'); fade.addColorStop(1, '#000')
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, 16)
  g.fillStyle = fade
  for (let i = 0; i < N; i++) if (foot[i]) g.fillRect(i * 4, 0, 4, 16)
  const t = new T.CanvasTexture(c); t.colorSpace = T.NoColorSpace
  return t
}
const CONTACT = .085

export class Spread {
  // spec.pieces: {img, x, z, h, sway?, stem?, water?, clock?, pin?}
  //   x, z  where the middle of the foot stands on the open spread (x < 0 is the left page)
  //   h     height in book units; width follows the artwork
  constructor(spec, textures, n) {
    this.group = new T.Group()
    this.targets = {}
    this.feet = {}
    this.pinAt = {}
    this.cards = []
    this.byName = {}
    this.s = {}
    const list = spec.pieces.map((p, i) => ({...p, i}))
    list.forEach(p => {
      const img = textures[p.img].image
      const wa = p.w || p.h * img.width / img.height
      const ac = p.x / SA
      p.a0 = ac - wa / 2; p.a1 = ac + wa / 2
      p.z0 = p.z - CA * Math.abs(ac)
      p.mid = p.a0 < 0 && p.a1 > 0 ? 0 : (p.a0 + p.a1) / 2
      p.base = p.stem || 0
      p.mask = readMask(n, p.img)
    })
    // cards nearer the reader lie on top when the book is shut
    const order = [...list].sort((p, q) => p.z0 - q.z0)
    order.forEach((p, rank) => {
      const g = new T.BufferGeometry()
      const cols = [p.a0, p.mid, p.a1]
      const pos = new T.BufferAttribute(new Float32Array(18), 3), nrm = new T.BufferAttribute(new Float32Array(18), 3)
      const uv = []
      for (let r = 0; r < 2; r++) for (const a of cols) uv.push((a - p.a0) / (p.a1 - p.a0), r)
      g.setAttribute('position', pos); g.setAttribute('normal', nrm)
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
      g.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4])
      const mesh = new T.Mesh(g, cardMaterial(textures[p.img], p, rank))
      mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false
      mesh.name = p.name || p.img
      this.group.add(mesh)
      const anchor = new T.Object3D(); this.group.add(anchor)
      this.targets[mesh.name] = anchor
      // a floating piece rides on a narrow strip of card
      let stem = null
      if (p.stem) {
        const sg = new T.BufferGeometry()
        sg.setAttribute('position', new T.BufferAttribute(new Float32Array(12), 3)); sg.setAttribute('normal', new T.BufferAttribute(new Float32Array(12), 3))
        sg.setIndex([0, 1, 3, 0, 3, 2])
        stem = new T.Mesh(sg, stemMaterial); stem.castShadow = true; stem.frustumCulled = false; this.group.add(stem)
      }
      // contact shade on the page along the foot
      let contact = null
      const ct = p.stem ? null : contactTexture(p.mask)
      if (ct) {
        const cg = new T.BufferGeometry()
        cg.setAttribute('position', new T.BufferAttribute(new Float32Array(18), 3)); cg.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
        cg.setIndex([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4])
        contact = new T.Mesh(cg, new T.MeshBasicMaterial({color: 0x2a1708, alphaMap: ct, transparent: true, depthWrite: false, opacity: 0, toneMapped: false}))
        contact.frustumCulled = false; contact.renderOrder = 1; this.group.add(contact)
      }
      // where a label for this piece goes when it should not cover the art: on the page, just in front of the foot
      const foot = new T.Object3D(); this.group.add(foot); this.feet[mesh.name] = foot
      this.pinAt[mesh.name] = p.pin === 'foot' ? foot : anchor
      const card = {...p, cols, pos, nrm, mesh, rank, anchor, foot, wig: 0, stemMesh: stem, contact}
      this.cards.push(card); this.byName[mesh.name] = card
    })
  }

  // a point of card k: a along the foot (negative on the left page), t up the card
  point(k, a, t, P, F, s, out) {
    const left = a < 0
    return out.copy(P).addScaledVector(left ? F.uL : F.uR, Math.abs(a) * SA).addScaledVector(Z, k.z0 + Math.abs(a) * CA)
      .addScaledVector(s.c, t).addScaledVector(left ? F.nL : F.nR, .0012)
  }

  // P: a point on the gutter. F: page frames. Returns how shut the fold is.
  update(P, F, time, hot, wind) {
    clockTime.value = time
    const s = solve(F, this.s), {c, shut} = s
    const alive = 1 - smooth(.02, .5, shut), shade = .5 * (1 - smooth(.1, .8, shut))
    for (const k of this.cards) {
      k.wig += ((hot === k.mesh.name ? 1 : 0) - k.wig) * .12
      const sway = alive * ((k.sway || 0) * wind * Math.sin(time * (1.1 + (k.i % 3) * .23) + k.i * 1.7) + k.wig * .02 * Math.sin(time * 5))
      for (let r = 0; r < 2; r++) for (let j = 0; j < 3; j++) {
        const a = k.cols[j], t = k.base + r * k.h, side = a < 0 || (a === 0 && j === 0) ? -1 : 1
        // idle sway slides the card along its own foot line, never out of its plane
        const aa = a === 0 ? 0 : Math.max(.02, Math.abs(a) + side * sway * t)
        const i = r * 3 + j
        tmp.copy(P).addScaledVector(side < 0 ? F.uL : F.uR, aa * SA).addScaledVector(Z, k.z0 + aa * CA).addScaledVector(c, t).addScaledVector(side < 0 ? F.nL : F.nR, .0012)
        k.pos.setXYZ(i, tmp.x, tmp.y, tmp.z)
        const nn = a === 0 ? s.nMid : side < 0 ? s.nPL : s.nPR
        k.nrm.setXYZ(i, nn.x, nn.y, nn.z)
      }
      k.pos.needsUpdate = k.nrm.needsUpdate = true
      const am = (k.a0 + k.a1) / 2, sd = am < 0 ? -1 : 1
      if (k.stemMesh) {
        const sp = k.stemMesh.geometry.attributes.position, sn = k.stemMesh.geometry.attributes.normal
        const u = sd < 0 ? F.uL : F.uR, n = sd < 0 ? F.nL : F.nR, nn = sd < 0 ? s.nPL : s.nPR
        for (let r = 0; r < 2; r++) for (let j = 0; j < 2; j++) {
          const t = r * (k.base + k.h * .3), aa = Math.abs(am) + (j ? .028 : -.028) + sd * sway * t
          tmp.copy(P).addScaledVector(u, aa * SA).addScaledVector(Z, k.z0 + aa * CA).addScaledVector(c, t).addScaledVector(n, .001)
          sp.setXYZ(r * 2 + j, tmp.x, tmp.y, tmp.z); sn.setXYZ(r * 2 + j, nn.x, nn.y, nn.z)
        }
        sp.needsUpdate = sn.needsUpdate = true
      }
      if (k.contact) {
        k.contact.visible = shade > .01
        k.contact.material.opacity = shade
        const cp = k.contact.geometry.attributes.position
        for (let r = 0; r < 2; r++) for (let j = 0; j < 3; j++) {
          const a = k.cols[j], side = a < 0 || (a === 0 && j === 0) ? -1 : 1
          const u = side < 0 ? F.uL : F.uR
          // across the foot, in the plane of the page
          tmp2.copy(Z).multiplyScalar(SA).addScaledVector(u, -CA)
          tmp.copy(P).addScaledVector(u, Math.abs(a) * SA).addScaledVector(Z, k.z0 + Math.abs(a) * CA)
            .addScaledVector(tmp2, (r ? -1 : 1) * CONTACT).addScaledVector(side < 0 ? F.nL : F.nR, .0006)
          cp.setXYZ(r * 3 + j, tmp.x, tmp.y, tmp.z)
        }
        cp.needsUpdate = true
      }
      k.anchor.position.copy(P).addScaledVector(sd < 0 ? F.uL : F.uR, Math.abs(am) * SA).addScaledVector(Z, k.z0 + Math.abs(am) * CA).addScaledVector(c, k.base + k.h * .55)
      tmp2.copy(Z).multiplyScalar(SA).addScaledVector(sd < 0 ? F.uL : F.uR, -CA)
      k.foot.position.copy(P).addScaledVector(sd < 0 ? F.uL : F.uR, Math.abs(am) * SA).addScaledVector(Z, k.z0 + Math.abs(am) * CA).addScaledVector(tmp2, .23)
      k.mesh.castShadow = shut < .97
    }
    return shut
  }

  // Where something can sit on this spread, for any pose (P, F).
  //   {card, u}          on the die-cut top edge at column u, body along the edge
  //   {card, u, across}  on the top edge, body square to the card
  //   {card, u, v, face} flat against the printed face at (u, v)
  // Returns {pos, up, fwd, lift}: a point, the body frame and the way off.
  perch(q, P, F) {
    const k = this.byName[q.card]
    if (!k) return null
    const s = solve(F, {})
    const a = k.a0 + q.u * (k.a1 - k.a0), left = a < 0, nP = left ? s.nPL : s.nPR
    const out = {pos: new T.Vector3(), up: new T.Vector3(), fwd: new T.Vector3(), lift: new T.Vector3()}
    if (q.face) {
      this.point(k, a, k.base + q.v * k.h, P, F, s, out.pos).addScaledVector(nP, .018)
      out.up.copy(nP); out.fwd.copy(s.c).applyAxisAngle(nP, q.roll || 0)
      out.lift.copy(nP).multiplyScalar(.75).addScaledVector(s.c, .66).normalize()
      out.len = .78                                           // further off a face before turning into the wind
      return out
    }
    if (q.across) {
      // body square to the card, wings out along the edge: sit on the highest point they cover
      const half = q.half ?? .36
      const t = k.mask.topMax((a - k.a0) / (k.a1 - k.a0), half / (k.a1 - k.a0))
      this.point(k, a, k.base + k.h * t, P, F, s, out.pos).addScaledVector(s.c, .016)
      out.up.copy(s.c)
      out.fwd.copy(nP).negate().addScaledVector(s.c, nP.dot(s.c)).normalize()
      out.lift.copy(s.c)
      return out
    }
    // rest the body on the chord across the local die line, clear of any bump under it
    const half = q.half ?? .26, S = 24, as = [], ts = []
    for (let i = 0; i <= S; i++) {
      let ai = a + (i / S * 2 - 1) * half
      ai = left ? Math.min(-.03, ai) : Math.max(.03, ai)
      as.push(ai); ts.push(k.base + k.h * k.mask.top((ai - k.a0) / (k.a1 - k.a0)))
    }
    let clear = 0
    for (let i = 0; i <= S; i++) clear = Math.max(clear, ts[i] - (ts[0] + (ts[S] - ts[0]) * i / S))
    const p0 = this.point(k, as[0], ts[0], P, F, s, new T.Vector3()), p1 = this.point(k, as[S], ts[S], P, F, s, new T.Vector3())
    out.fwd.subVectors(p1, p0).normalize().multiplyScalar(q.flip ? -1 : 1)
    out.up.copy(s.c).addScaledVector(out.fwd, -s.c.dot(out.fwd)).normalize()
    out.pos.addVectors(p0, p1).multiplyScalar(.5).addScaledVector(out.up, clear + .016)
    out.lift.copy(out.up)
    return out
  }

  // Signed distance of a world point to each plate of every card, with the
  // point's place on the card. Used by the collision check.
  *probe(pt, P, F) {
    const s = solve(F, {})
    for (const k of this.cards) for (const side of [-1, 1]) {
      if (side < 0 ? k.a0 >= 0 : k.a1 <= 0) continue
      const h = side < 0 ? s.hL : s.hR, n = side < 0 ? s.nPL : s.nPR
      const d = tmp.copy(pt).sub(P).addScaledVector(Z, -k.z0).addScaledVector(side < 0 ? F.nL : F.nR, -.0012)
      const e12 = h.dot(s.c), b1 = d.dot(h), b2 = d.dot(s.c), det = 1 - e12 * e12
      const al = (b1 - e12 * b2) / det, tau = (b2 - e12 * b1) / det
      if (al < 0) continue
      const a = side * al
      yield {card: k, dist: d.dot(n), u: (a - k.a0) / (k.a1 - k.a0), v: (tau - k.base) / k.h, w: k.a1 - k.a0}
    }
  }
}
