// The red paper butterfly: one printed sheet folded along the body. It sits
// on something different in every chapter, in whatever plane that thing is,
// and crosses each page turn through the open air in front of the book.
import * as T from 'three'
import {BH, pose, restFrames, coverFrame} from './book.js'

const smooth = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u) }
const UP = new T.Vector3(0, 1, 0)
export const WINGSPAN = .7, LIFT = .5

// Where it sits, chapter by chapter (0 is the closed cover). In the last
// chapter it is gone: it flies off for good while the page turns.
export const perches = [
  {cover: true, x: 3.28, z: 1.5, yaw: -.55},
  {card: 'wall', u: .33, v: .86, face: true, roll: .14},      // on the nursery wall, facing the reader
  {card: 'birch', u: .17, v: .82, face: true, roll: -.4},     // on the crown of the first tree past the falls
  {card: 'card4', u: .5, half: .2},                           // on the finished mark, the last step of the process
  {card: 'wall', u: .915, v: .73, face: true, roll: .55},     // on a leaf of the monstera
  {away: true},
]
const FAR = new T.Vector3(13, 9.5, -24)

// Frame {pos, up, fwd, lift} of the perch of chapter n with its spread lying open.
export function perchFrame(n, spread) {
  const q = perches[n]
  if (q.away) return {away: true, pos: FAR}
  if (q.cover) {
    const f = coverFrame(q.x, q.z)
    return {pos: f.pos, up: f.up, fwd: new T.Vector3(Math.sin(q.yaw), 0, -Math.cos(q.yaw)), lift: f.up.clone(), flat: true}
  }
  const R = restFrames(n)
  const f = spread?.perch(q, R.P, R) ?? null
  if (f && q.face) f.flat = true
  return f
}

// Times within a turn: sit, lift off, out in front, far point, back in, above the perch, sit.
// The paper only moves between .1 and .9 and is nearly still at .22 and .78.
export const KNOT = [0, .07, .22, .5, .78, .93, 1]
const cr = (a, b, c, d, t) => .5 * ((2 * b) + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (-a + 3 * b - 3 * c + d) * t * t * t)
const pts = Array.from({length: 7}, () => new T.Vector3())

// Position on the way from perch A to perch B at turn fraction s. A pure
// function, so scrubbing back and forth retraces the same path.
export function flight(k, s, A, B, out) {
  const [a, al, f1, fm, f2, bl, b] = pts
  a.copy(A.pos)
  al.copy(A.pos).addScaledVector(A.lift, A.len ?? LIFT)
  const zf = BH + 1.0, side = k % 2 ? 1 : -1
  f1.set(al.x * .8, Math.max(al.y + .55, 2.1), zf)
  if (B.away) {
    // out to the front, round the fore-edge of the book, then off into the evening
    fm.set(5.7, 3.1, 2.4); f2.set(8.6, 5.6, -5); bl.copy(B.pos); b.copy(B.pos).multiplyScalar(1.4)
  } else {
    b.copy(B.pos); bl.copy(B.pos).addScaledVector(B.lift, B.len ?? LIFT)
    f2.set(bl.x * .8, Math.max(bl.y + .55, 2.1), zf)
    fm.set((al.x + bl.x) * .4 + side * .7, 2.75, BH + 2.1)
  }
  if (s <= KNOT[1]) return out.lerpVectors(a, al, smooth(0, 1, s / KNOT[1]))
  if (s >= KNOT[5]) return B.away ? out.copy(bl) : out.lerpVectors(bl, b, smooth(0, 1, (s - KNOT[5]) / (1 - KNOT[5])))
  let i = 1
  while (s > KNOT[i + 1]) i++
  const t = (s - KNOT[i]) / (KNOT[i + 1] - KNOT[i])
  const p0 = pts[i - 1], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2]
  return out.set(cr(p0.x, p1.x, p2.x, p3.x, t), cr(p0.y, p1.y, p2.y, p3.y, t), cr(p0.z, p1.z, p2.z, p3.z, t))
}
// 0 sitting, 1 fully in the air
export const airborne = (s, away) => s <= KNOT[1] ? s / KNOT[1] : s >= KNOT[5] && !away ? (1 - s) / (1 - KNOT[5]) : 1

// How much the line wanders with time: only in the open air in front of the book.
export const wander = (s, away) => smooth(KNOT[2], KNOT[2] + .08, s) * (away ? 1 : 1 - smooth(KNOT[4] - .08, KNOT[4], s))

// How far the body has turned from its sitting frame to its flying one.
export const turned = air => smooth(.6, 1, air)

// Lowest wing angle allowed (radians above the body plane): near a surface the wings stay up.
export const wingFloor = air => T.MathUtils.lerp(.2, -.55, smooth(.55, 1, air))

// World positions of points on the paper for a pose, for drawing nothing: used by the collision check.
export function samplePoints(pos, quat, theta, out = []) {
  const half = WINGSPAN / 2, len = WINGSPAN / 1.313 / 2
  let n = 0
  for (const sx of [-1, 1]) for (const r of [.3, .65, 1]) for (const z of [-.8, 0, .8]) {
    const v = (out[n++] ??= new T.Vector3())
    v.set(sx * r * half * Math.cos(theta), r * half * Math.sin(theta), z * len * (1 - .35 * r)).applyQuaternion(quat).add(pos)
  }
  for (const z of [-.9, 0, .9]) (out[n++] ??= new T.Vector3()).set(0, 0, z * len).applyQuaternion(quat).add(pos)
  out.length = n
  return out
}

const m4 = new T.Matrix4(), vx = new T.Vector3(), vy = new T.Vector3(), vz = new T.Vector3()
export function frameQuat(fwd, up, out) {
  vz.copy(fwd).negate().normalize()
  vx.crossVectors(up, vz).normalize()
  vy.crossVectors(vz, vx)
  return out.setFromRotationMatrix(m4.makeBasis(vx, vy, vz))
}

function build(map) {
  const fly = new T.Group()
  const half = WINGSPAN / 2, len = WINGSPAN * map.image.height / map.image.width
  // thin paper lets some light through, so the shaded side never goes dull
  const mat = new T.MeshStandardMaterial({map, alphaTest: .5, side: T.DoubleSide, roughness: 1, metalness: 0, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: .1, color: 0xe6cfc9})
  mat.alphaToCoverage = true
  mat.onBeforeCompile = s => {
    // printed on both sides; the underside is a touch paler
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      if (!gl_FrontFacing) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.96, .91, .82), .06);`)
  }
  const wings = [-1, 1].map(sx => {
    const g = new T.PlaneGeometry(half, len, 4, 4)
    g.rotateX(-Math.PI / 2); g.translate(sx * half / 2, 0, 0)
    const p = g.attributes.position, uv = g.attributes.uv
    for (let i = 0; i < p.count; i++) {
      const r = Math.abs(p.getX(i)) / half
      uv.setXY(i, .5 + sx * r * .5, .5 - p.getZ(i) / len)
      p.setY(i, .016 * r * r)                                // the sheet keeps a little curl
    }
    g.computeVertexNormals()
    const mesh = new T.Mesh(g, mat); mesh.castShadow = mesh.receiveShadow = true
    const pivot = new T.Group(); pivot.add(mesh); fly.add(pivot)
    return pivot
  })
  return {fly, wings}
}

export function createButterfly(scene, map) {
  const {fly, wings} = build(map); scene.add(fly)
  const pos = new T.Vector3(), a = new T.Vector3(), b = new T.Vector3(), tan = new T.Vector3()
  const qSit = new T.Quaternion(), qAir = new T.Quaternion(), qGoal = new T.Quaternion()
  const frames = [], pitch = new T.Quaternion(), XAXIS = new T.Vector3(1, 0, 0)
  let lastP = 0, dirSign = 1, theta = 1, primed = false
  const frameOf = (n, pops) => frames[n] ??= perchFrame(n, pops[n])
  const fallback = () => ({pos: new T.Vector3(0, 2.4, BH + 1), up: UP.clone(), fwd: new T.Vector3(1, 0, 0), lift: UP.clone()})
  return {
    object: fly,
    update(time, dt, state, pops, cam, env) {
      const p = state.progress, {k, s} = pose(p)
      const A = frameOf(k, pops) || fallback(), B = frameOf(k + 1, pops) || fallback()
      const away = !!B.away
      // gone by the time the last spread lies open
      fly.visible = !(away && s > .97)
      if (!fly.visible) { lastP = p; return }
      if (p !== lastP) dirSign = Math.sign(p - lastP) || dirSign
      lastP = p
      flight(k, s, A, B, pos)
      let air = airborne(s, away)

      // heading: along the path in the direction of travel, nose a little up
      flight(k, Math.min(1, s + .004), A, B, a); flight(k, Math.max(0, s - .004), A, B, b)
      tan.subVectors(a, b).multiplyScalar(dirSign)
      tan.y *= .35
      if (tan.lengthSq() < 1e-10) tan.set(dirSign, 0, 0)
      frameQuat(tan.normalize(), UP, qGoal)
      pitch.setFromAxisAngle(XAXIS, .42 + .12 * Math.sin(time * 2.3))
      qGoal.multiply(pitch)
      if (!primed) { qAir.copy(qGoal); primed = true }
      qAir.slerp(qGoal, env.reduce ? 1 : 1 - Math.exp(-dt * 7))
      const near = s < .5 || away ? A : B
      frameQuat(near.fwd, near.up, qSit)
      fly.quaternion.copy(qSit).slerp(qAir, turned(air))

      // in the open air the line is never quite straight
      const free = env.reduce ? 0 : wander(s, away)
      pos.x += free * .07 * Math.sin(time * 1.7 + k); pos.y += free * .09 * Math.sin(time * 2.9); pos.z += free * .06 * Math.sin(time * 1.3 + 2)

      // first arrival, from beyond the left edge of the frame
      const enter = env.reduce ? 1 : smooth(.4, 3.6, env.elapsed)
      if (enter < 1) {
        const f = 1 - enter
        pos.x -= 9.5 * f; pos.y += 2.4 * Math.pow(f, .55) + .25 * Math.sin(time * 3) * f; pos.z += 2.6 * f
        air = Math.max(air, smooth(0, .12, f))
        frameQuat(tan.set(1, -.12, -.25).normalize(), UP, qGoal)
        fly.quaternion.slerp(qGoal.multiply(pitch), smooth(0, .2, f))
      }
      fly.position.copy(pos)

      // wings: slow folding at rest with long pauses, quick beats with short glides in the air.
      // Flat against a face they stay mostly open, so the print faces the reader.
      const lively = Math.sin(time * .29) > -.15 ? 1 : .15
      const rest = near.flat ? .36 + .3 * lively * Math.sin(time * 1.15) : .78 + .5 * lively * Math.sin(time * 1.15)
      const glide = Math.sin(time * 2.1 + 1) > .72 ? .25 : 1
      const beat = .42 + .95 * glide * Math.sin(time * 24)
      const want = env.reduce ? (near.flat ? .4 : 1) : Math.max(wingFloor(air), T.MathUtils.lerp(rest, beat, smooth(.05, .6, air)))
      theta += (want - theta) * Math.min(1, dt * 30)
      wings[0].rotation.z = -theta; wings[1].rotation.z = theta
    },
  }
}
