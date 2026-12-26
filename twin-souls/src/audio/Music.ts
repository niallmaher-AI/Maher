/**
 * The music. All of it was written for this game and is played live by the code below; there are no recordings.
 *
 * It borrows the habits of medieval European music: a MODE instead of a modern major or minor key (Dorian for the village),
 * a drone and open fifths instead of chords, dance time in groups of three, and a tune passed between a lute and a
 * recorder. To replace it with recordings, keep setMood(), tick(), on and volume, and play files instead.
 */
export type Mood = 'village' | 'under' | 'combat';

/** A tune is a list of bars. Each note is a pitch and a length in eighths; "-" is a rest. */
type Tune = string[];
const VILLAGE_A: Tune = ['D4 3 A4 2 G4 1', 'F4 2 G4 1 E4 3', 'F4 2 E4 1 D4 2 C4 1', 'D4 3 A3 3', 'D4 3 A4 2 B4 1', 'C5 2 B4 1 A4 3', 'G4 2 F4 1 E4 2 C4 1', 'D4 6'];
const VILLAGE_B: Tune = ['A4 2 B4 1 C5 3', 'D5 2 C5 1 A4 3', 'B4 2 A4 1 G4 2 F4 1', 'E4 3 A4 3', 'F4 2 G4 1 A4 3', 'G4 2 F4 1 E4 3', 'F4 1 E4 1 D4 1 C4 2 E4 1', 'D4 6'];
const UNDER: Tune = ['D4 6', 'Eb4 3 D4 3', 'C4 4 D4 2', '- 6', 'F4 4 Eb4 2', 'C4 3 D4 3', 'D4 6', '- 6', 'A3 4 C4 2', 'D4 3 F4 3', 'Eb4 4 C4 2', 'D4 6', '- 6', '- 6'];
const COMBAT_A: Tune = ['D4 1 D4 1 F4 1 D4 1 D4 1 G4 1', 'F4 1 E4 1 C4 1 D4 3', 'D4 1 D4 1 F4 1 A4 1 G4 1 F4 1', 'E4 1 C4 1 E4 1 D4 3'];
const COMBAT_B: Tune = ['A4 2 G4 1 A4 3', 'C5 2 A4 1 G4 3', 'F4 1 G4 1 A4 1 G4 1 F4 1 E4 1', 'D4 6'];

type Voice = 'lute' | 'recorder' | 'fiddle';
/** One passage: who plays the tune, the bass note under each bar, and whether the drum joins in. */
interface Section { tune: Tune | null; voices: Voice[]; bass: string[]; drum?: boolean }
interface Piece { /** Seconds for one eighth. */ eighth: number; sections: Section[] }

const A_BASS = ['D3', 'C3', 'D3', 'A2', 'D3', 'A2', 'C3', 'D3'], B_BASS = ['A2', 'D3', 'G2', 'A2', 'D3', 'C3', 'C3', 'D3'], REST_BASS = ['D3', 'A2', 'C3', 'D3'];
const PIECES: Record<Mood, Piece> = {
  village: { eighth: 0.31, sections: [
    { tune: null, voices: [], bass: ['D3', 'A2'] },
    { tune: VILLAGE_A, voices: ['lute'], bass: A_BASS },
    { tune: VILLAGE_A, voices: ['recorder'], bass: A_BASS, drum: true },
    { tune: VILLAGE_B, voices: ['recorder', 'lute'], bass: B_BASS, drum: true },
    { tune: VILLAGE_A, voices: ['fiddle'], bass: A_BASS, drum: true },
    { tune: VILLAGE_B, voices: ['lute'], bass: B_BASS },
    { tune: null, voices: [], bass: REST_BASS },
  ] },
  under: { eighth: 0.52, sections: [{ tune: UNDER, voices: ['fiddle'], bass: UNDER.map((_, i) => (i % 2 ? '-' : 'D3')) }, { tune: UNDER, voices: ['lute'], bass: UNDER.map((_, i) => (i % 4 ? '-' : 'A2')) }] },
  combat: { eighth: 0.18, sections: [
    { tune: COMBAT_A, voices: ['lute'], bass: ['D3', 'C3', 'D3', 'D3'], drum: true },
    { tune: COMBAT_A, voices: ['lute', 'fiddle'], bass: ['D3', 'C3', 'D3', 'D3'], drum: true },
    { tune: COMBAT_B, voices: ['fiddle', 'recorder'], bass: ['D3', 'C3', 'F3', 'D3'], drum: true },
    { tune: COMBAT_B, voices: ['recorder', 'lute'], bass: ['D3', 'C3', 'F3', 'D3'], drum: true },
  ] },
};

const STEPS: Record<string, number> = { C: 0, D: 2, Eb: 3, E: 4, F: 5, G: 7, A: 9, B: 11 };
/** "A4" is 440 vibrations a second, and every 12 steps doubles it. */
export function pitch(name: string): number {
  const m = /^([A-G]b?)(\d)$/.exec(name); if (!m || !(m[1] in STEPS)) throw new Error(`Unknown note "${name}"`);
  return 440 * 2 ** ((STEPS[m[1]] - 9) / 12 + Number(m[2]) - 4);
}
export function readBar(bar: string): { note: string; length: number }[] {
  const w = bar.split(' '); return Array.from({ length: w.length / 2 }, (_, i) => ({ note: w[i * 2], length: Number(w[i * 2 + 1]) }));
}
/** Every bar of every piece. Used by the tests to catch mistakes in the score. */
export const SCORE = Object.values(PIECES).flatMap((p) => p.sections.map((s) => ({ tune: s.tune, bass: s.bass })));

/** How far ahead notes are handed to the browser, in seconds, so that a slow frame never makes the music stumble. */
const AHEAD = 0.6;
/** Balances the music under the sound effects. */
const LEVEL = 0.5;

export class Music {
  private readonly output: GainNode;
  private readonly dry: GainNode;
  private readonly strings = new Map<string, AudioBuffer>();
  private readonly skin: AudioBuffer;
  private readonly places: Record<Mood, { section: number; bar: number }> = { village: { section: 0, bar: 0 }, under: { section: 0, bar: 0 }, combat: { section: 0, bar: 0 } };
  private mood: Mood | null = null;
  private bus: GainNode | null = null;
  private nextBar = 0;
  private _on = true;
  private _volume = 0.5;

  constructor(private readonly c: BaseAudioContext, to: AudioNode) {
    this.output = c.createGain(); this.output.connect(to);
    // The echo of a stone hall: the sound is repeated thousands of times, fading away.
    this.dry = c.createGain(); this.dry.connect(this.output);
    const n = Math.floor(c.sampleRate * 1.8), hall = c.createBuffer(2, n, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = hall.getChannelData(ch); let soft = 0; for (let i = 0; i < n; i++) { soft += ((Math.random() * 2 - 1) - soft) * 0.35; d[i] = soft * (1 - i / n) ** 3; } }
    const echo = c.createConvolver(), wet = c.createGain(); echo.buffer = hall; wet.gain.value = 0.35; this.dry.connect(echo); echo.connect(wet); wet.connect(this.output);
    this.skin = c.createBuffer(1, Math.floor(c.sampleRate * 0.4), c.sampleRate); const s = this.skin.getChannelData(0); for (let i = 0; i < s.length; i++) s[i] = Math.random() * 2 - 1;
    this.setLevel();
  }
  get on(): boolean { return this._on; }
  set on(v: boolean) { if (v === this._on) return; this._on = v; this.setLevel(); if (v) this.nextBar = 0; }
  get volume(): number { return this._volume; }
  set volume(v: number) { this._volume = v; this.setLevel(); }
  private setLevel(): void { this.output.gain.setTargetAtTime(this._on ? this._volume * 2 * LEVEL : 0, this.c.currentTime, 0.08); }

  setMood(mood: Mood): void {
    if (mood === this.mood) return;
    const t = this.c.currentTime; this.mood = mood;
    // Fade out what was playing. Each piece remembers its place, so the village tune carries on after a fight.
    if (this.bus) { const old = this.bus; old.gain.setTargetAtTime(0, t, mood === 'combat' ? 0.12 : 0.5); if (typeof window !== 'undefined') setTimeout(() => old.disconnect(), 5000); }
    this.bus = this.c.createGain(); this.bus.connect(this.dry); this.nextBar = t + (mood === 'combat' ? 0.15 : 1.2);
    if (mood === 'combat') this.places.combat = { section: 0, bar: 0 };
  }

  /** Call often. Writes the next bar whenever the music is about to run out. */
  tick(ahead = AHEAD): void {
    if (!this.mood || !this._on) return;
    const t = this.c.currentTime; if (this.nextBar < t) this.nextBar = t + 0.1;
    while (this.nextBar < t + ahead) {
      const piece = PIECES[this.mood], place = this.places[this.mood], section = piece.sections[place.section];
      this.playBar(section, place.bar, this.nextBar, piece.eighth);
      this.nextBar += piece.eighth * 6;
      if (++place.bar >= section.bass.length) { place.bar = 0; place.section = (place.section + 1) % piece.sections.length; }
    }
  }

  private playBar(s: Section, bar: number, t: number, e: number): void {
    if (s.tune) s.voices.forEach((voice, v) => {
      let at = 0;
      for (const { note, length } of readBar(s.tune![bar])) {
        if (note !== '-') {
          const start = t + at * e + Math.random() * 0.012, hz = pitch(note);
          if (voice === 'lute') {
            // Now and then a long note gets a quick turn, as a player would add.
            if (length >= 3 && Math.random() < 0.3) { this.pluck(hz * 1.1225, start, 0.3); this.pluck(hz, start + e * 0.35, 0.5); } else this.pluck(hz, start, v ? 0.35 : 0.55);
          } else if (voice === 'recorder') this.blow(hz * 2, start, length * e * 0.92, 0.085);
          else this.bow(hz, start, length * e * 0.96, 0.075);
        }
        at += length;
      }
    });
    if (s.bass[bar] !== '-') {
      const low = pitch(s.bass[bar]);
      this.pluck(low, t, 0.5); this.pluck(low * 1.5, t + 2 * e, 0.22); this.pluck(low * 2, t + 3 * e, 0.3); this.pluck(low * 1.5, t + 5 * e, 0.2);
      this.bow(146.83, t, 6 * e + 0.15, 0.022); this.bow(220, t, 6 * e + 0.15, 0.016); // The drone, D and A.
    }
    if (s.drum) for (const [at, hard] of [[0, 1], [2, 0.35], [3, 0.7], [5, 0.4]]) this.drum(t + at * e, hard);
  }

  /** A plucked string. A burst of noise goes round a loop as long as one vibration, and each trip smooths it a little. */
  private pluck(hz: number, t: number, level: number): void {
    const id = hz.toFixed(1); let b = this.strings.get(id);
    if (!b) {
      const rate = this.c.sampleRate, n = Math.floor(rate * 2.2), period = Math.max(2, Math.round(rate / hz - 0.5)), d = new Float32Array(n);
      let soft = 0; for (let i = 0; i < period; i++) { soft += ((Math.random() * 2 - 1) - soft) * 0.55; d[i] = soft; }
      let mean = 0; for (let i = 0; i < period; i++) mean += d[i] / period; for (let i = 0; i < period; i++) d[i] -= mean;
      for (let i = period; i < n; i++) d[i] = (d[i - period] + (i > period ? d[i - period - 1] : 0)) * 0.4985;
      let top = 0; for (const x of d) top = Math.max(top, Math.abs(x)); for (let i = 0; i < n; i++) d[i] *= Math.min(1, (n - i) / 4000) / top;
      b = this.c.createBuffer(1, n, rate); b.copyToChannel(d, 0); this.strings.set(id, b);
    }
    const s = this.c.createBufferSource(), g = this.c.createGain(); s.buffer = b;
    // The loop is a whole number of samples long, which is slightly out of tune. Playing it a touch faster or slower fixes that.
    s.playbackRate.value = hz * (Math.max(2, Math.round(this.c.sampleRate / hz - 0.5)) + 0.5) / this.c.sampleRate; g.gain.value = level; s.connect(g); g.connect(this.bus!); s.start(t);
  }
  private shape(g: AudioParam, t: number, length: number, level: number, attack: number): void { g.setValueAtTime(0, t); g.linearRampToValueAtTime(level, t + attack); g.setValueAtTime(level, Math.max(t + attack, t + length - 0.06)); g.linearRampToValueAtTime(0, t + length + 0.05); }
  /** A recorder: almost a pure tone, with a little breath. */
  private blow(hz: number, t: number, length: number, level: number): void {
    const g = this.c.createGain(); this.shape(g.gain, t, length, level, 0.05); g.connect(this.bus!);
    for (const [k, a] of [[1, 1], [2, 0.12], [3, 0.16]]) { const o = this.c.createOscillator(), v = this.c.createGain(); o.frequency.value = hz * k; o.detune.setValueAtTime(-18, t); o.detune.linearRampToValueAtTime(0, t + 0.07); v.gain.value = a; o.connect(v); v.connect(g); o.start(t); o.stop(t + length + 0.08); }
    const n = this.c.createBufferSource(), f = this.c.createBiquadFilter(), v = this.c.createGain(); n.buffer = this.skin; n.loop = true; f.type = 'bandpass'; f.frequency.value = hz * 2; f.Q.value = 1.5; v.gain.value = 0.1; n.connect(f); f.connect(v); v.connect(g); n.start(t); n.stop(t + length + 0.08);
  }
  /** A medieval fiddle: a bright, buzzing wave, softened, with a slow wobble on longer notes. */
  private bow(hz: number, t: number, length: number, level: number): void {
    const o = this.c.createOscillator(), f = this.c.createBiquadFilter(), g = this.c.createGain(); o.type = 'sawtooth'; o.frequency.value = hz; f.type = 'lowpass'; f.frequency.value = Math.min(2600, hz * 5); f.Q.value = 0.7;
    if (length > 0.7) { const w = this.c.createOscillator(), d = this.c.createGain(); w.frequency.value = 5.1; d.gain.setValueAtTime(0, t); d.gain.linearRampToValueAtTime(7, t + length * 0.6); w.connect(d); d.connect(o.detune); w.start(t); w.stop(t + length + 0.08); }
    this.shape(g.gain, t, length, level, 0.08); o.connect(f); f.connect(g); g.connect(this.bus!); o.start(t); o.stop(t + length + 0.08);
  }
  /** A frame drum: a falling thud and the slap of a hand on skin. */
  private drum(t: number, hard: number): void {
    const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(85, t + 0.12); g.gain.setValueAtTime(0.32 * hard, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.28); o.connect(g); g.connect(this.bus!); o.start(t); o.stop(t + 0.3);
    const n = this.c.createBufferSource(), f = this.c.createBiquadFilter(), v = this.c.createGain(); n.buffer = this.skin; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.8; v.gain.setValueAtTime(0.22 * hard, t); v.gain.exponentialRampToValueAtTime(0.001, t + 0.07); n.connect(f); f.connect(v); v.connect(this.bus!); n.start(t); n.stop(t + 0.1);
  }
}
