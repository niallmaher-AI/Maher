/**
 * TEMPORARY SOUND. Every sound is generated with the browser's Web Audio API, so there are no audio files.
 * The rest of the game only calls play('hit') or setPlace(1, 'tunnels', false). To use recordings later, load them here and
 * play them from the same two functions. Music and background sounds are chosen by chapter and place: see scores/.
 *
 * Loudness: small built-in speakers cannot play much below 250 Hz, so every sound also has something above that. The
 * browser playthrough measures each one and fails if any would be too quiet to hear.
 */
import { Music } from './Music';
import { FAIR, Soundscape, type Skies } from './Soundscape';
import { pieceFor, sceneFor } from './scores';
import { MOMENTS, type MomentId } from './scores/moments';
import type { Place } from './scores/types';

export type SoundName = 'step' | 'swing' | 'hit' | 'block' | 'hurt' | 'light' | 'shadow' | 'stone' | 'pickup' | 'click' | 'page' | 'level' | 'jump' | 'shatter' | 'encounter' | 'heal' | 'good' | 'perfect' | 'parry' | 'tick' | 'crow' | 'bark' | 'growl' | 'cluck' | 'bleat' | 'bell' | 'horn' | 'knock' | 'bird' | 'whisper' | 'wings' | 'crumble' | 'mew' | 'purr' | 'greatBell' | 'deepDrum' | 'cleave' | 'solara' | 'umbra' | 'umbraLands' | 'eclipse' | 'eclipseLands';

/** Places where the weather can be heard. */
const OPEN_AIR = new Set<Place>(['surface', 'peace', 'mountain', 'city', 'camp', 'island', 'moor', 'quarry', 'quiet', 'gate']);

export class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  /** Music and background together, so that both can fall silent for a moment. */
  private around: GainNode | null = null;
  /** Null until the browser allows sound. */
  music: Music | null = null;
  nature: Soundscape | null = null;
  private _natureVolume = 0.5;
  private _musicOn = true;
  private _musicVolume = 0.5;
  private place = '';
  private _volume = 0.7;

  /** Browsers only allow sound after a click or key press, so this is called from the first one. */
  start(): void {
    if (this.context) { if (this.context.state !== 'running') void this.context.resume(); return; }
    try {
      const c = new AudioContext(); this.context = c;
      this.master = c.createGain(); this.master.gain.value = this._volume; 
      // A soft limit: quiet sounds pass unchanged, and loud moments are rounded off instead of distorting.
      const limit = c.createWaveShaper(); limit.curve = Float32Array.from({ length: 2049 }, (_, i) => Math.tanh((i / 1024 - 1) * 1.2) / 1.2);
      this.master.connect(limit); limit.connect(c.destination);
      // Music and background sounds have their own paths to the speakers, so that each has its own volume.
      this.around = c.createGain(); this.around.connect(limit);
      this.music = new Music(c, this.around); this.music.on = this._musicOn; this.music.volume = this._musicVolume;
      this.nature = new Soundscape(c, this.around); this.nature.volume = this._natureVolume;
      // Safari and macOS can stop the sound when another program or output device takes over. Start it again on return.
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.start(); });
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch { this.context = null; }
  }
  get musicOn(): boolean { return this._musicOn; }
  set musicOn(v: boolean) { this._musicOn = v; if (this.music) this.music.on = v; }
  get musicVolume(): number { return this._musicVolume; }
  set musicVolume(v: number) { this._musicVolume = v; if (this.music) this.music.volume = v; }
  get natureVolume(): number { return this._natureVolume; }
  set natureVolume(v: number) { this._natureVolume = v; if (this.nature) this.nature.volume = v; }
  /** Call every frame, in every mode, so that the music carries on in menus. */
  tick(): void { if (this.running) { this.music?.tick(); this.nature?.tick(); } }

  /** True once the browser has allowed sound. */
  get running(): boolean { return this.context?.state === 'running'; }
  get volume(): number { return this._volume; }
  set volume(v: number) { this._volume = v; if (this.master) this.master.gain.value = v; }

  setPlace(chapter: number, place: Place, fighting: boolean): void {
    // The game asks every frame, but only a change needs a new fade.
    const wanted = `${chapter} ${place} ${fighting} ${this.scene}`; if (!this.context || wanted === this.place) return;
    this.place = wanted;
    this.music?.play(this.scene && !fighting ? MOMENTS[this.scene] : pieceFor(chapter, place, fighting), fighting);
    this.nature?.setScene(sceneFor(chapter, place), fighting ? 0.5 : 1, OPEN_AIR.has(place));
  }

  /** Music for a great moment of the story, until it is given null. Fights still have their own. */
  moment(id: MomentId | null): void { this.scene = id; }
  private scene: MomentId | null = null;

  private sky = '';
  /** The weather changes the background sounds of places in the open air. Null means fair weather by day, as on the title screen. */
  setWeather(now: { air: { rain: number; snow: number; mist: number; wind: number }; night: number } | null): void {
    if (!this.nature) return;
    // Rounded to twentieths, so that a new fade begins only when there is something to hear.
    const step = (v: number) => Math.round(v * 20) / 20, w: Skies = now ? { rain: step(now.air.rain), wind: step(now.air.wind), hush: step(Math.max(now.air.snow, now.air.mist)), night: step(now.night) } : FAIR;
    const wanted = JSON.stringify(w); if (wanted === this.sky) return;
    this.sky = wanted; this.nature.setWeather(w);
  }

  /** Music and background go quiet at once, stay so for some seconds, and come back slowly. */
  hush(seconds: number): void {
    if (!this.context || !this.around) return; const t = this.context.currentTime, g = this.around.gain;
    g.cancelScheduledValues(t); g.setTargetAtTime(0.04, t, 0.08); g.setTargetAtTime(1, t + seconds, 0.5);
  }
  private burst(length: number, frequency: number, q: number, level: number, type: BiquadFilterType = 'bandpass', slide = 1, delay = 0): void {
    const c = this.context!, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(frequency, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * slide), t + length); f.Q.value = q;
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(level * 0.01, t + length); s.connect(f); f.connect(g); g.connect(this.master!); s.start(t, Math.random()); s.stop(t + length);
  }
  private tone(hz: number, length: number, level: number, type: OscillatorType = 'sine', slide = 1, delay = 0): void {
    const c = this.context!, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * slide, t + length);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g); g.connect(this.master!); o.start(t); o.stop(t + length + 0.02);
  }

  play(name: SoundName): void {
    if (!this.context || !this.noise) return;
    switch (name) {
      case 'step': this.burst(0.11, 650 + Math.random() * 300, 0.8, 0.75, 'lowpass', 0.5); break;
      case 'jump': this.burst(0.18, 500, 0.7, 0.8, 'bandpass', 1.6); break;
      case 'swing': this.burst(0.22, 900, 1.6, 1.3, 'bandpass', 2.4); break;
      case 'cleave': this.burst(0.34, 420, 1.3, 1.5, 'bandpass', 2.6); this.tone(110, 0.3, 0.16, 'triangle', 1.5); break;
      // Solara is a bell, struck once and clear. Umbra is breath: a low rush that grows, and then a door closing.
      case 'solara': for (const [h, v, long] of [[523, 0.2, 2.2], [1046, 0.12, 1.8], [1318, 0.09, 1.5], [1568, 0.07, 1.2], [2793, 0.03, 0.8]]) this.tone(h, long, v); this.tone(784, 1.6, 0.07, 'sine', 1, 0.18); break;
      case 'umbra': for (let i = 0; i < 7; i++) this.burst(0.22, 150 + i * 70, 1.4, 0.18 + i * 0.13, 'bandpass', 1.5, i * 0.07); this.tone(58, 0.75, 0.4, 'sine', 1.35); this.tone(87, 0.7, 0.16, 'triangle', 1.3); break;
      case 'umbraLands': this.tone(96, 0.8, 0.5, 'sine', 0.42); this.burst(0.5, 520, 0.9, 1, 'lowpass', 0.15); this.burst(0.7, 1500, 1.6, 0.22, 'bandpass', 0.2, 0.04); break;
      // The Eclipse goes from both of them to nothing. When it lands, both sound at once.
      case 'eclipse': this.tone(1046, 0.45, 0.13, 'sine', 0.5); this.tone(116, 0.55, 0.4, 'sine', 0.4); this.burst(0.4, 1300, 1.2, 0.35, 'bandpass', 0.12); break;
      case 'eclipseLands': this.play('umbraLands'); this.play('solara'); for (const [h, v] of [[98, 0.24], [147, 0.16], [196, 0.14]]) this.tone(h, 2.6, v); this.burst(0.9, 260, 0.8, 0.9, 'lowpass', 0.3); break;
      case 'hit': this.burst(0.18, 1100, 0.7, 0.9, 'lowpass', 0.3); this.tone(260, 0.18, 0.35, 'triangle', 0.5); break;
      case 'block': for (const h of [1240, 1870, 2730]) this.tone(h, 0.4, 0.14, 'triangle', 0.985); this.burst(0.08, 2600, 1, 0.6); break;
      case 'good': this.tone(784, 0.22, 0.2, 'triangle'); break;
      case 'perfect': this.tone(988, 0.2, 0.22, 'triangle'); this.tone(1319, 0.45, 0.24, 'triangle', 1, 0.05); break;
      case 'parry': for (const h of [1480, 2217, 3320]) this.tone(h, 0.7, 0.15, 'triangle', 0.99); this.burst(0.1, 3400, 1, 0.7); break;
      case 'tick': this.tone(1175, 0.09, 0.26, 'triangle', 0.98); break;
      case 'crow': [0, 0.28, 0.6].forEach((at) => { this.tone(620, 0.19, 0.16, 'sawtooth', 0.72, at); this.burst(0.19, 1500, 2.5, 0.4, 'bandpass', 0.7, at); }); break;
      case 'bark': [0, 0.24].forEach((at) => { this.tone(430, 0.13, 0.3, 'sawtooth', 0.5, at); this.burst(0.12, 900, 1.2, 0.8, 'bandpass', 0.5, at); }); break;
      case 'growl': this.tone(92, 0.9, 0.3, 'sawtooth', 0.85); this.burst(0.9, 480, 2, 0.9, 'bandpass', 0.8); break;
      case 'cluck': [0, 0.13, 0.31].forEach((at) => this.tone(720, 0.09, 0.26, 'triangle', 0.65, at)); break;
      case 'bleat': [0, 0.09, 0.18, 0.27, 0.36, 0.45].forEach((at) => this.tone(470, 0.1, 0.24, 'sawtooth', 0.9, at)); break;
      case 'bell': for (const [h, v] of [[196, 0.2], [392, 0.17], [466, 0.13], [588, 0.12], [784, 0.07]]) this.tone(h, 4, v); break;
      // Very low and long, with a slow beat between two of its notes, as a great bell has. The higher notes carry it on small speakers.
      case 'greatBell': for (const [h, v, long] of [[98, 0.3, 7], [196, 0.2, 6.5], [197.4, 0.16, 6.5], [235, 0.15, 5], [294, 0.13, 4.5], [392, 0.12, 4], [588, 0.05, 2.5]]) this.tone(h, long, v, 'sine', 1); this.burst(0.12, 700, 0.8, 0.7, 'bandpass', 0.6); break;
      case 'deepDrum': this.tone(62, 0.7, 0.5, 'sine', 0.7); this.tone(124, 0.4, 0.22, 'triangle', 0.7); this.burst(0.14, 330, 1, 0.6, 'bandpass', 0.6); break;
      case 'mew': this.tone(610, 0.16, 0.12, 'triangle', 1.32); this.tone(800, 0.34, 0.14, 'triangle', 0.72, 0.13); this.burst(0.3, 1700, 3, 0.12, 'bandpass', 0.8, 0.1); break;
      case 'purr': for (let i = 0; i < 26; i++) this.burst(0.034, 300 + (i % 13 < 7 ? 70 : 0), 1.6, i % 13 === 7 ? 0.25 : 0.75, 'bandpass', 0.8, i * 0.046); break;
      case 'horn': this.tone(294, 1.7, 0.13, 'sawtooth', 0.99); this.tone(440, 1.4, 0.1, 'sawtooth', 0.99, 0.5); break;
      case 'knock': [0, 0.26, 0.52].forEach((at) => { this.tone(310, 0.1, 0.4, 'triangle', 0.7, at); this.burst(0.06, 900, 1, 0.6, 'bandpass', 0.6, at); }); break;
      case 'bird': [2300, 2750, 2450, 3100].forEach((h, i) => this.tone(h, 0.14, 0.16, 'sine', 1.12, i * 0.15)); break;
      case 'whisper': [0, 0.35, 0.8].forEach((at) => this.burst(0.4, 2100, 3, 0.55, 'bandpass', 0.7, at)); break;
      case 'wings': for (let i = 0; i < 7; i++) this.burst(0.08, 800, 0.8, 0.6, 'bandpass', 0.6, i * 0.085); break;
      case 'hurt': this.burst(0.25, 800, 0.8, 0.8, 'lowpass', 0.4); this.tone(180, 0.3, 0.4, 'triangle', 0.6); break;
      case 'light': [523, 659, 784, 1047].forEach((h, i) => this.tone(h, 0.9, 0.16, 'sine', 1, i * 0.06)); break;
      case 'heal': [392, 523, 659].forEach((h, i) => this.tone(h, 0.8, 0.17, 'sine', 1, i * 0.09)); break;
      case 'shadow': this.tone(170, 0.8, 0.3, 'sawtooth', 0.25); this.burst(0.6, 1400, 1.2, 0.25, 'bandpass', 0.1); break;
      case 'shatter': this.burst(0.5, 3200, 0.7, 0.4, 'highpass', 0.6); [1500, 2100, 2900].forEach((h, i) => this.tone(h, 0.5, 0.06, 'triangle', 0.9, i * 0.03)); break;
      case 'stone': this.burst(2.4, 110, 1, 0.8, 'lowpass', 0.8); this.burst(2.2, 520, 1.2, 0.9, 'bandpass', 0.7); this.tone(48, 2.2, 0.25, 'sine', 0.85); break;
      // A long fall of stone: a rumble, then single blocks landing.
      case 'crumble': this.burst(2.6, 420, 0.8, 1.0, 'lowpass', 0.5); this.burst(1.8, 900, 0.9, 0.6, 'bandpass', 0.5, 0.1); for (let i = 0; i < 12; i++) this.burst(0.14, 700 + Math.random() * 900, 1, 0.7, 'bandpass', 0.4, 0.25 + i * 0.13 + Math.random() * 0.08); break;
      case 'pickup': this.tone(660, 0.16, 0.28, 'triangle'); this.tone(990, 0.3, 0.26, 'triangle', 1, 0.07); break;
      case 'click': this.tone(520, 0.09, 0.32, 'triangle'); break;
      case 'page': this.burst(0.22, 2400, 0.6, 0.3, 'highpass', 0.7); break;
      case 'level': [392, 494, 587, 784].forEach((h, i) => this.tone(h, 1.3, 0.18, 'triangle', 1, i * 0.12)); break;
      case 'encounter': this.tone(73, 1.8, 0.4, 'sawtooth', 0.94); this.tone(77.8, 1.8, 0.3, 'sawtooth', 0.94); this.tone(311, 1.8, 0.12, 'sawtooth', 0.94); this.burst(0.9, 200, 1, 0.4, 'lowpass', 0.4); break;
    }
  }
}
