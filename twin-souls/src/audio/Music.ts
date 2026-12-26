/**
 * Plays the music, one bar at a time. The tunes are in scores/, one file for each chapter, and the instruments are in
 * Instruments.ts. All of it was written for this game; there are no recordings.
 *
 * It borrows the habits of medieval European music: a MODE instead of a modern major or minor key, a drone and open
 * fifths instead of chords, and time in groups of three. To replace it with recordings, keep play(), tick(), on and volume,
 * and play files instead.
 */
import { hall, Instruments, pitch } from './Instruments';
import type { Piece, Section } from './scores/types';

export function readBar(bar: string): { note: string; length: number }[] {
  const w = bar.split(' '); return Array.from({ length: w.length / 2 }, (_, i) => ({ note: w[i * 2], length: Number(w[i * 2 + 1]) }));
}

/** How far ahead notes are handed to the browser, in seconds, so that a slow frame never makes the music stumble. */
const AHEAD = 0.6;
/** Balances the music under the sound effects. */
const LEVEL = 0.7;

export class Music {
  private readonly output: GainNode;
  private readonly dry: GainNode;
  private readonly band: Instruments;
  /** Where each piece had got to. */
  private readonly places = new Map<Piece, { section: number; bar: number }>();
  private piece: Piece | null = null;
  private bus: GainNode | null = null;
  private nextBar = 0;
  private _on = true;
  private _volume = 0.5;

  constructor(private readonly c: BaseAudioContext, to: AudioNode) {
    this.band = new Instruments(c);
    this.output = c.createGain();
    // Takes the edge off high, sharp tones.
    const soft = c.createBiquadFilter(); soft.type = 'lowpass'; soft.frequency.value = 2200; soft.Q.value = 0.3; this.output.connect(soft); soft.connect(to);
    this.dry = c.createGain(); this.dry.connect(this.output);
    const echo = c.createConvolver(), wet = c.createGain(); echo.buffer = hall(c, 2.8); wet.gain.value = 0.45; this.dry.connect(echo); echo.connect(wet); wet.connect(this.output);
    this.setLevel();
  }
  get on(): boolean { return this._on; }
  set on(v: boolean) { if (v === this._on) return; this._on = v; this.setLevel(); if (v) this.nextBar = 0; }
  get volume(): number { return this._volume; }
  set volume(v: number) { this._volume = v; this.setLevel(); }
  private setLevel(): void { this.output.gain.setTargetAtTime(this._on ? this._volume * 2 * LEVEL : 0, this.c.currentTime, 0.08); }

  /** Changes to another piece by fading. A fight starts sooner than a new place does, but is played a little more quietly. Each piece remembers its place, so the village tune carries on after a fight. */
  play(piece: Piece, fighting = false): void {
    if (piece === this.piece) return;
    const t = this.c.currentTime, old = this.bus; this.piece = piece;
    if (old) { old.gain.cancelScheduledValues(t); old.gain.setTargetAtTime(0, t, fighting ? 0.4 : 1); if (typeof window !== 'undefined') setTimeout(() => old.disconnect(), 8000); }
    this.bus = this.c.createGain(); this.bus.gain.setValueAtTime(0, t); this.bus.gain.setTargetAtTime(fighting ? 0.75 : 1, t + 0.3, fighting ? 0.4 : 1); this.bus.connect(this.dry);
    this.nextBar = t + (fighting ? 0.4 : 1.2);
  }

  /** Call often. Writes the next bar whenever the music is about to run out. */
  tick(ahead = AHEAD): void {
    const piece = this.piece; if (!piece || !this._on) return;
    const t = this.c.currentTime; if (this.nextBar < t) this.nextBar = t + 0.1;
    let place = this.places.get(piece); if (!place) this.places.set(piece, place = { section: 0, bar: 0 });
    while (this.nextBar < t + ahead) {
      const section = piece.sections[place.section];
      this.playBar(piece, section, place.bar, this.nextBar);
      this.nextBar += piece.eighth * 6;
      if (++place.bar >= section.bass.length) { place.bar = 0; place.section = (place.section + 1) % piece.sections.length; }
    }
  }

  private playBar(piece: Piece, s: Section, bar: number, t: number): void {
    const { band } = this, to = this.bus!, e = piece.eighth;
    if (s.tune) s.voices.forEach((voice, v) => {
      let at = 0; const share = v ? 0.55 : 1; // The second player stays behind the first.
      for (const { note, length } of readBar(s.tune![bar])) {
        if (note !== '-') {
          // People never play exactly on time, or exactly as loudly twice.
          const start = t + at * e + Math.random() * 0.015, hz = pitch(note), long = length * e, touch = share * (0.92 + Math.random() * 0.16);
          if (voice === 'harp') band.harp(to, hz, start, 0.36 * touch);
          else if (voice === 'flute') band.flute(to, hz, start, long * 0.94, 0.085 * touch);
          else if (voice === 'choir') band.choir(to, hz, start, long * 0.96, 0.15 * touch);
          else band.bell(to, hz, start, 0.1 * touch);
        }
        at += length;
      }
    });
    const low = pitch(s.bass[bar]);
    band.harp(to, low, t, 0.27); if (!piece.still) { band.harp(to, low * 1.5, t + 2 * e, 0.15); band.harp(to, low * 2, t + 4 * e, 0.17); }
    piece.drone.forEach((note, i) => band.drone(to, pitch(note), t, 6 * e, i ? 0.016 : 0.024));
    if (s.drum) { band.drum(to, t, 0.3); band.drum(to, t + 3 * e, 0.17); }
  }
}
