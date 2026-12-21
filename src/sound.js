// Sound is off until the reader turns it on. Everything is made in code with Web Audio, no recordings:
//   the bed       an evening meadow: a soft breeze (filtered noise that swells and settles) and a few crickets
//   a page turn   a short paper swish (band-passed noise with a quick rise and a long tail), half a second into every turn
const PAGE_VOLUME = .5, PAGE_DELAY = .5, AMBIENCE_VOLUME = 1
const FADE = .9   // seconds, switching the sound on and off

let ctx, out, bedOut, pageOut, noise, enabled = false, queued = []

// two seconds of white noise, reused by every source
function noiseBuffer() {
  const b = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = b.getChannelData(0)
  let seed = 7
  for (let i = 0; i < d.length; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1 }
  return b
}
const loopNoise = () => { const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true; return s }

// the breeze: low-passed noise whose cutoff and level drift with two slow, unrelated waves
function breeze() {
  const src = loopNoise(), lp = ctx.createBiquadFilter(), gain = ctx.createGain()
  lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = .4
  gain.gain.value = .16
  for (const [rate, depth, param] of [[.07, 260, lp.frequency], [.11, .06, gain.gain]]) {
    const lfo = ctx.createOscillator(), amt = ctx.createGain()
    lfo.frequency.value = rate; amt.gain.value = depth
    lfo.connect(amt).connect(param); lfo.start()
  }
  src.connect(lp).connect(gain).connect(bedOut); src.start()
}
// one cricket: a few quick pulses of a high tone
function chirp(at, pitch, pan) {
  const osc = ctx.createOscillator(), gain = ctx.createGain(), p = ctx.createStereoPanner()
  osc.type = 'sine'; osc.frequency.value = pitch; p.pan.value = pan
  gain.gain.value = 0
  for (let k = 0; k < 3; k++) {
    const t = at + k * .045
    gain.gain.setValueAtTime(0, t); gain.gain.linearRampToValueAtTime(.022, t + .008); gain.gain.linearRampToValueAtTime(0, t + .03)
  }
  osc.connect(gain).connect(p).connect(bedOut); osc.start(at); osc.stop(at + .2)
}
// crickets come and go: a chirp every second or two from one of three places in the field
function crickets() {
  let seed = 3
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const voices = [[4300, -.6], [4650, .4], [4050, .1]]
  setInterval(() => {
    if (!enabled) return
    const [pitch, pan] = voices[Math.floor(rnd() * voices.length)]
    const at = ctx.currentTime + .05 + rnd() * .4
    chirp(at, pitch, pan); if (rnd() < .5) chirp(at + .35, pitch, pan)
  }, 1300)
}

export function toggle() {
  enabled = !enabled
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain(); out.gain.value = 0; out.connect(ctx.destination)
    bedOut = ctx.createGain(); bedOut.gain.value = AMBIENCE_VOLUME; bedOut.connect(out)
    pageOut = ctx.createGain(); pageOut.gain.value = PAGE_VOLUME; pageOut.connect(out)
    noise = noiseBuffer(); breeze(); crickets()
  }
  const now = ctx.currentTime
  out.gain.cancelScheduledValues(now); out.gain.setValueAtTime(out.gain.value, now)
  if (enabled) {
    ctx.resume()
    out.gain.linearRampToValueAtTime(1, now + FADE)
  } else {
    out.gain.linearRampToValueAtTime(0, now + FADE)
    pageRest()
    setTimeout(() => { if (!enabled) ctx.suspend() }, FADE * 1000 + 100)
  }
  return enabled
}

// Call once when a page (or the cover) starts to turn.
export function pageTurn() {
  if (!enabled || !ctx) return
  const at = ctx.currentTime + PAGE_DELAY
  const src = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter(), gain = ctx.createGain()
  src.buffer = noise
  bp.type = 'bandpass'; bp.Q.value = .8
  bp.frequency.setValueAtTime(900, at); bp.frequency.exponentialRampToValueAtTime(2600, at + .12); bp.frequency.exponentialRampToValueAtTime(1200, at + .45)
  hp.type = 'highpass'; hp.frequency.value = 280
  gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(.9, at + .06); gain.gain.exponentialRampToValueAtTime(.001, at + .5)
  src.connect(bp).connect(hp).connect(gain).connect(pageOut)
  src.start(at, Math.random() * 1.4); src.stop(at + .55)
  const entry = {source: src, at}
  queued.push(entry)
  src.onended = () => { queued = queued.filter(q => q !== entry) }
}

// Call when a page falls back without turning: a sound that has not started yet is dropped.
export function pageRest() {
  if (!ctx) return
  for (const q of queued) if (q.at > ctx.currentTime) q.source.stop()
  queued = queued.filter(q => q.at <= ctx.currentTime)
}
