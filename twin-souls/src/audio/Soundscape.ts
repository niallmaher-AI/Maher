/**
 * The natural sounds behind the music: wind, leaves, running water, a fire, drips, birds. All of them are made in code.
 *
 * A scene is a mixture of these layers. The mixtures are in scores/, with each chapter's music. Some layers are a steady
 * noise passed through a filter; others are small events that happen at random moments, always quietly.
 */
import { hall, Instruments, pitch } from './Instruments';
import type { Layer, Scene } from './scores/types';

const STEADY = ['wind', 'leaves', 'water', 'hum', 'rain'] as const, EVENTS = ['fire', 'drips', 'birds', 'chimes', 'owl'] as const;
type EventLayer = (typeof EVENTS)[number];
/** The average number of seconds between two events. */
const EVERY: Record<EventLayer, number> = { fire: 0.22, drips: 2.6, birds: 7, chimes: 17, owl: 34 };
/** Notes that agree with the music of any chapter written so far. */
const CHIMES = ['A4', 'E4', 'D5', 'A5'];
const AHEAD = 0.6;
/** How long one scene takes to turn into another: about four times this many seconds. */
const FADE = 1.4;
/** Balances these sounds under the music. */
const LEVEL = 0.24;

/** The sky as the ear knows it, each from 0 to 1. `hush` is the quiet that snow and mist bring. */
export interface Skies { rain: number; wind: number; hush: number; night: number }
/** The weather the scenes in scores/ were written for. */
export const FAIR: Skies = { rain: 0, wind: 0.2, hush: 0, night: 0 };

/** What the weather does to a scene in the open air. A scene without birds has no owl either, because the story relies on that silence. */
export function weathered(scene: Scene, s: Skies): Scene {
  const calm = 1 - s.hush * 0.3, gust = (1 + (s.wind - FAIR.wind) * 0.6) * calm, out: Scene = { ...scene, wind: (scene.wind ?? 0) * gust, leaves: (scene.leaves ?? 0) * gust * (1 - s.night * 0.4), rain: s.rain, birds: (scene.birds ?? 0) * (1 - s.night) * (1 - s.rain), owl: scene.birds ? s.night * (1 - s.rain) : 0 };
  if (scene.fire) out.fire = scene.fire * (1 - s.rain * 0.5); return out;
}

export class Soundscape {
  private readonly output: GainNode;
  private readonly layers: Record<Layer, GainNode>;
  private readonly noise: AudioBuffer;
  private readonly band: Instruments;
  private readonly next: Record<EventLayer, number> = { fire: 0, drips: 0, birds: 0, chimes: 0, owl: 0 };
  private place: Scene = {};
  private level = 1;
  private open = false;
  private skies = FAIR;
  /** The mixture playing now, with the weather included. */
  private scene: Scene = {};
  private _volume = 0.5;

  constructor(private readonly c: BaseAudioContext, to: AudioNode) {
    this.band = new Instruments(c);
    this.output = c.createGain(); this.output.connect(to); this.setLevel();
    const cave = c.createConvolver(), wet = c.createGain(); cave.buffer = hall(c, 2.4); wet.gain.value = 0.8; cave.connect(wet); wet.connect(this.output);
    const layer = (echo = false) => { const g = c.createGain(); g.gain.value = 0; g.connect(this.output); if (echo) g.connect(cave); return g; };
    this.layers = { wind: layer(), leaves: layer(), water: layer(), hum: layer(), fire: layer(), drips: layer(true), birds: layer(true), chimes: layer(true), rain: layer(), owl: layer(true) };
    this.noise = softNoise(c, 11);
    this.stream('wind', 340, 0.6, 1.5, 0.043, 110); this.stream('leaves', 1900, 0.4, 0.5, 0.071, 350);
    this.stream('water', 520, 0.7, 0.8, 0.11, 40); this.stream('water', 1250, 0.9, 0.4, 0.17, 120);
    this.stream('rain', 780, 0.35, 0.42, 0.05, 90); this.stream('rain', 3100, 0.5, 0.34, 0.083, 260);
    // A low hum for the places underground, on G and D, to agree with the music there.
    for (const [hz, level] of [[98, 0.08], [146.8, 0.06], [196, 0.035], [293.7, 0.016]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = hz; g.gain.value = level; o.connect(g); g.connect(this.layers.hum); o.start(); }
  }
  get volume(): number { return this._volume; }
  set volume(v: number) { this._volume = v; this.setLevel(); }
  private setLevel(): void { this.output.gain.setTargetAtTime(this._volume * 2 * LEVEL, this.c.currentTime, 0.08); }

  /** Noise through a filter that wanders slowly around its centre, getting a little louder and quieter as it goes. */
  private stream(layer: (typeof STEADY)[number], centre: number, q: number, level: number, wander: number, by: number): void {
    const c = this.c, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; n.loop = true; f.type = 'bandpass'; f.frequency.value = centre; f.Q.value = q; g.gain.value = level;
    const slow = (speed: number, depth: number, to: AudioParam) => { const o = c.createOscillator(), d = c.createGain(); o.frequency.value = speed; d.gain.value = depth; o.connect(d); d.connect(to); o.start(); };
    slow(wander, by, f.frequency); slow(wander * 0.62, level * 0.3, g.gain);
    n.connect(f); f.connect(g); g.connect(this.layers[layer]); n.start(0, Math.random() * 10);
  }

  /** `level` turns the whole scene down, for example during a fight. `open` says whether the weather reaches this place. */
  setScene(scene: Scene, level = 1, open = false): void { this.place = scene; this.level = level; this.open = open; this.blend(); }
  /** Keeps the place and its level, and changes only what the sky does to it. */
  setWeather(skies: Skies): void { this.skies = skies; this.blend(); }
  private blend(): void {
    const t = this.c.currentTime, scene = this.scene = this.open ? weathered(this.place, this.skies) : this.place, level = this.level;
    for (const id of [...STEADY, ...EVENTS]) this.layers[id].gain.setTargetAtTime((scene[id] ?? 0) * level, t, FADE);
  }

  /** Call often. Plans the small events a moment before they are due. */
  tick(ahead = AHEAD): void {
    const t = this.c.currentTime;
    for (const id of EVENTS) {
      if (!this.scene[id]) { this.next[id] = 0; continue; }
      const wait = () => EVERY[id] * (0.3 + Math.random() * 1.4);
      if (this.next[id] < t) this.next[id] = t + wait();
      while (this.next[id] < t + ahead) { this.event(id, this.next[id]); this.next[id] += wait(); }
    }
  }
  private event(id: EventLayer, t: number): void {
    const to = this.layers[id], some = (from: number, upTo: number) => from + Math.random() * (upTo - from);
    if (id === 'fire') this.crackle(to, t, some(700, 2100), some(0.02, 0.07), some(0.1, 0.5));
    else if (id === 'drips') { const hz = some(620, 1050); this.glide(to, t, hz, hz * 1.35, 0.09, some(0.03, 0.07)); }
    else if (id === 'birds') { let at = t; const hz = some(1900, 2500), notes = 2 + Math.floor(Math.random() * 3); for (let i = 0; i < notes; i++) { const h = hz * some(0.88, 1.15); this.glide(to, at, h, h * some(0.94, 1.08), 0.16, some(0.012, 0.024)); at += some(0.2, 0.34); } }
    else if (id === 'owl') { const hz = some(330, 380); for (const [at, long] of [[0, 0.38], [0.85, 0.16], [1.1, 0.7]]) this.glide(to, t + at, hz, hz * 0.96, long, 0.05); }
    else this.band.bell(to, pitch(CHIMES[Math.floor(Math.random() * CHIMES.length)]), t, some(0.02, 0.04));
  }
  private crackle(to: AudioNode, t: number, hz: number, length: number, level: number): void {
    const s = this.c.createBufferSource(), f = this.c.createBiquadFilter(), g = this.c.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = hz; f.Q.value = 1.2;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + 0.004); g.gain.setTargetAtTime(0, t + 0.004, length / 3); s.connect(f); f.connect(g); g.connect(to); s.start(t, Math.random() * 10); s.stop(t + length * 2);
  }
  private glide(to: AudioNode, t: number, from: number, upTo: number, length: number, level: number): void {
    const o = this.c.createOscillator(), g = this.c.createGain(); o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(upTo, t + length);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + length * 0.3); g.gain.linearRampToValueAtTime(0, t + length); o.connect(g); g.connect(to); o.start(t); o.stop(t + length + 0.02);
  }
}

/** Pink noise: like the hiss of an untuned radio, but with the high part turned down, as in rain or a stream. Its end is blended into its beginning, so the loop has no seam. */
function softNoise(c: BaseAudioContext, seconds: number): AudioBuffer {
  const n = Math.floor(c.sampleRate * seconds), blend = Math.floor(c.sampleRate * 0.5), raw = new Float32Array(n + blend); let a = 0, b = 0, d = 0;
  for (let i = 0; i < raw.length; i++) { const w = Math.random() * 2 - 1; a = 0.99765 * a + w * 0.099046; b = 0.963 * b + w * 0.2965164; d = 0.57 * d + w * 1.0526913; raw[i] = (a + b + d + w * 0.1848) * 0.12; }
  const out = c.createBuffer(1, n, c.sampleRate), o = out.getChannelData(0); o.set(raw.subarray(0, n));
  for (let i = 0; i < blend; i++) { const k = i / blend; o[i] = raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k); }
  return out;
}
