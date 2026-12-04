/**
 * Subtle UI click sound: a short, soft "tap" made with the Web Audio API
 * (no audio files). Very quiet on purpose. Browsers only allow sound after
 * a user gesture, and a click is one, so this never autoplays.
 */

let ctx: AudioContext | null = null
let out: GainNode | null = null

function audio() {
  if (!ctx) {
    ctx = new AudioContext()
    out = ctx.createGain()
    out.gain.value = 0.5
    const soften = ctx.createBiquadFilter()
    soften.type = 'lowpass'
    soften.frequency.value = 3200
    out.connect(soften).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

/** Soft tap. `strong` gives a slightly fuller tap for primary buttons. */
export function tap(strong = false) {
  const c = audio()
  const t = c.currentTime

  // body: a quick sine "pop" that drops in pitch
  const o = c.createOscillator()
  const g = c.createGain()
  o.type = 'sine'
  o.frequency.setValueAtTime(strong ? 620 : 900, t)
  o.frequency.exponentialRampToValueAtTime(strong ? 240 : 420, t + 0.06)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(strong ? 0.09 : 0.06, t + 0.004)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09)
  o.connect(g).connect(out!)
  o.start(t)
  o.stop(t + 0.1)

  // texture: a tiny filtered click on top
  const len = Math.floor(c.sampleRate * 0.012)
  const buf = c.createBuffer(1, len, c.sampleRate)
  const d = buf.getChannelData(0)
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
  const n = c.createBufferSource()
  n.buffer = buf
  const hp = c.createBiquadFilter()
  hp.type = 'highpass'
  hp.frequency.value = 2500
  const ng = c.createGain()
  ng.gain.value = 0.025
  n.connect(hp).connect(ng).connect(out!)
  n.start(t)
}
