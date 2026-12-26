/**
 * The instruments, each made from simple waves and noise. There are no recordings.
 *
 * They share one habit: nothing starts suddenly. Every note swells or is plucked softly, and high, sharp tones are filtered out.
 */
const STEPS: Record<string, number> = { C: 0, D: 2, Eb: 3, E: 4, F: 5, 'F#': 6, G: 7, A: 9, Bb: 10, B: 11 };
/** "A4" is 440 vibrations a second, and every 12 steps doubles it. */
export function pitch(name: string): number {
  const m = /^([A-G][b#]?)(\d)$/.exec(name); if (!m || !(m[1] in STEPS)) throw new Error(`Unknown note "${name}"`);
  return 440 * 2 ** ((STEPS[m[1]] - 9) / 12 + Number(m[2]) - 4);
}

/** Two seconds or so of a stone hall: the sound is repeated thousands of times, fading away. */
export function hall(c: BaseAudioContext, seconds: number): AudioBuffer {
  const n = Math.floor(c.sampleRate * seconds), b = c.createBuffer(2, n, c.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let soft = 0; for (let i = 0; i < n; i++) { soft += ((Math.random() * 2 - 1) - soft) * 0.25; d[i] = soft * (1 - i / n) ** 3; } }
  return b;
}

export class Instruments {
  private readonly strings = new Map<string, { buffer: AudioBuffer; rate: number }>();
  constructor(private readonly c: BaseAudioContext) {}

  /** A harp string. A burst of noise goes round a loop as long as one vibration, and each trip smooths it a little. */
  harp(to: AudioNode, hz: number, t: number, level: number): void {
    const id = hz.toFixed(1); let s = this.strings.get(id);
    if (!s) {
      const rate = this.c.sampleRate, n = Math.floor(rate * 3.5), period = Math.max(2, Math.round(rate / hz - 0.5)), d = new Float32Array(n);
      // Smoothing the noise first is like plucking with the pad of a finger instead of a nail.
      let soft = 0; for (let i = 0; i < period * 2; i++) { soft += ((Math.random() * 2 - 1) - soft) * 0.22; if (i >= period) d[i - period] = soft; }
      let mean = 0; for (let i = 0; i < period; i++) mean += d[i] / period; for (let i = 0; i < period; i++) d[i] -= mean;
      for (let i = period; i < n; i++) d[i] = (d[i - period] + (i > period ? d[i - period - 1] : 0)) * 0.4988;
      let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); for (let i = 0; i < n; i++) d[i] *= Math.min(1, i / (rate * 0.01), (n - i) / (rate * 0.5)) / top;
      const buffer = this.c.createBuffer(1, n, rate); buffer.copyToChannel(d, 0);
      // The loop is a whole number of samples long, which is slightly out of tune. Playing it a touch faster or slower fixes that.
      s = { buffer, rate: hz * (period + 0.5) / rate }; this.strings.set(id, s);
    }
    const p = this.c.createBufferSource(), g = this.c.createGain(); p.buffer = s.buffer; p.playbackRate.value = s.rate; g.gain.value = level; p.connect(g); g.connect(to); p.start(t);
  }

  /** Swells to a level, holds it, and lets it go. Returns the time when the sound is over. */
  private swell(g: AudioParam, t: number, length: number, level: number, attack: number, release: number): number {
    const a = Math.min(attack, length * 0.6), end = t + length;
    g.setValueAtTime(0, t); g.linearRampToValueAtTime(level, t + a); g.setValueAtTime(level, end); g.linearRampToValueAtTime(0, end + release); return end + release + 0.02;
  }
  /** One steady wave, playing from t until end. */
  private wave(to: AudioNode, type: OscillatorType, hz: number, level: number, t: number, end: number, detune = 0): OscillatorNode {
    const o = this.c.createOscillator(), g = this.c.createGain(); o.type = type; o.frequency.value = hz; o.detune.value = detune; g.gain.value = level; o.connect(g); g.connect(to); o.start(t); o.stop(end); return o;
  }

  /** A wooden flute: almost a pure tone, with a slow waver on longer notes. */
  flute(to: AudioNode, hz: number, t: number, length: number, level: number): void {
    const g = this.c.createGain(), end = this.swell(g.gain, t, length, level, 0.14, 0.18); g.connect(to);
    const parts = [[1, 1], [2, 0.14], [3, 0.05]].map(([k, a]) => this.wave(g, 'sine', hz * k, a, t, end));
    if (length > 0.9) { const w = this.c.createOscillator(), d = this.c.createGain(); w.frequency.value = 4.4; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(6, t + length * 0.7); w.connect(d); parts.forEach((o) => d.connect(o.detune)); w.start(t); w.stop(end); }
  }

  /** A few people humming. Three slightly different waves pass through two filters shaped like a mouth saying "oo". */
  choir(to: AudioNode, hz: number, t: number, length: number, level: number): void {
    const g = this.c.createGain(), end = this.swell(g.gain, t, length, level, 0.6, 0.9); g.connect(to);
    for (const [centre, q, a] of [[380, 1.2, 1], [820, 3, 0.4]]) {
      const f = this.c.createBiquadFilter(), v = this.c.createGain(); f.type = 'bandpass'; f.frequency.value = centre; f.Q.value = q; v.gain.value = a; f.connect(v); v.connect(g);
      for (const detune of [-7, 0, 6]) this.wave(f, 'sawtooth', hz, 0.33, t, end, detune);
    }
  }

  /** A small bell touched with a soft hammer. */
  bell(to: AudioNode, hz: number, t: number, level: number): void {
    for (const [k, a, seconds] of [[1, 1, 3.2], [2, 0.3, 1.8], [2.99, 0.1, 0.9]]) {
      const g = this.c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level * a, t + 0.02); g.gain.setTargetAtTime(0, t + 0.02, seconds / 5); g.connect(to); this.wave(g, 'sine', hz * k, 1, t, t + seconds);
    }
  }

  /** The held note under a tune. It overlaps with the next one, so that the join cannot be heard. */
  drone(to: AudioNode, hz: number, t: number, length: number, level: number): void {
    const g = this.c.createGain(), f = this.c.createBiquadFilter(), end = this.swell(g.gain, t, length, level, 0.8, 0.8); f.type = 'lowpass'; f.frequency.value = 620; f.Q.value = 0.3; f.connect(g); g.connect(to);
    this.wave(f, 'sawtooth', hz, 0.5, t, end, -2); this.wave(f, 'triangle', hz, 0.7, t, end, 2);
  }

  /** A frame drum played with the palm: a low, round beat without a slap. */
  drum(to: AudioNode, t: number, level: number): void {
    const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(165, t); o.frequency.exponentialRampToValueAtTime(92, t + 0.16);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.012); g.gain.setTargetAtTime(0, t + 0.012, 0.09); o.connect(g); g.connect(to); o.start(t); o.stop(t + 0.7);
  }
}
