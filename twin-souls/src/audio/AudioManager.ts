/**
 * TEMPORARY SOUND. Every sound is generated with the browser's Web Audio API, so there are no audio files.
 * The rest of the game only calls play('hit') or setPlace('tunnels'). To use recordings later, load them here and play them
 * from the same two functions.
 */
export type SoundName = 'step' | 'swing' | 'hit' | 'block' | 'hurt' | 'light' | 'shadow' | 'stone' | 'pickup' | 'click' | 'page' | 'level' | 'jump' | 'shatter' | 'encounter' | 'heal';

export class AudioManager {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private noise: AudioBuffer | null = null;
  private wind: GainNode | null = null;
  private drone: GainNode | null = null;
  private _volume = 0.7;

  /** Browsers only allow sound after a click or key press, so this is called from the first one. */
  start(): void {
    if (this.context) { if (this.context.state === 'suspended') void this.context.resume(); return; }
    try {
      const c = new AudioContext(); this.context = c;
      this.master = c.createGain(); this.master.gain.value = this._volume; this.master.connect(c.destination);
      this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
      const d = this.noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      this.ambience(c, this.master);
    } catch { this.context = null; }
  }
  get volume(): number { return this._volume; }
  set volume(v: number) { this._volume = v; if (this.master) this.master.gain.value = v; }

  private ambience(c: AudioContext, out: GainNode): void {
    // Wind: noise through a slowly wandering filter.
    const n = c.createBufferSource(); n.buffer = this.noise; n.loop = true;
    const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 340; f.Q.value = 0.8;
    const lfo = c.createOscillator(), depth = c.createGain(); lfo.frequency.value = 0.09; depth.gain.value = 170; lfo.connect(depth); depth.connect(f.frequency); lfo.start();
    this.wind = c.createGain(); this.wind.gain.value = 0.07; n.connect(f); f.connect(this.wind); this.wind.connect(out); n.start();
    // A low, slightly out-of-tune chord for the places underground.
    this.drone = c.createGain(); this.drone.gain.value = 0;
    for (const hz of [55, 55.6, 82.4, 110.7]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = hz; g.gain.value = hz > 100 ? 0.12 : 0.3; o.connect(g); g.connect(this.drone); o.start(); }
    this.drone.connect(out);
  }
  setPlace(place: 'surface' | 'tunnels' | 'sanctuary', fighting: boolean): void {
    if (!this.context) return;
    const t = this.context.currentTime;
    this.wind?.gain.setTargetAtTime(place === 'surface' ? 0.07 : 0.015, t, 1.5);
    this.drone?.gain.setTargetAtTime((place === 'surface' ? 0.0 : place === 'tunnels' ? 0.1 : 0.17) + (fighting ? 0.12 : 0), t, 1.2);
  }

  private burst(length: number, frequency: number, q: number, level: number, type: BiquadFilterType = 'bandpass', slide = 1, delay = 0): void {
    const c = this.context!, t = c.currentTime + delay, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(frequency, t); f.frequency.exponentialRampToValueAtTime(Math.max(30, frequency * slide), t + length); f.Q.value = q;
    g.gain.setValueAtTime(level, t); g.gain.exponentialRampToValueAtTime(0.0001, t + length); s.connect(f); f.connect(g); g.connect(this.master!); s.start(t, Math.random()); s.stop(t + length);
  }
  private tone(hz: number, length: number, level: number, type: OscillatorType = 'sine', slide = 1, delay = 0): void {
    const c = this.context!, t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(hz, t); o.frequency.exponentialRampToValueAtTime(hz * slide, t + length);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + length); o.connect(g); g.connect(this.master!); o.start(t); o.stop(t + length + 0.02);
  }

  play(name: SoundName): void {
    if (!this.context || !this.noise) return;
    switch (name) {
      case 'step': this.burst(0.09, 260 + Math.random() * 160, 0.8, 0.13, 'lowpass', 0.5); break;
      case 'jump': this.burst(0.16, 500, 0.7, 0.1, 'bandpass', 1.6); break;
      case 'swing': this.burst(0.2, 900, 1.6, 0.26, 'bandpass', 2.4); break;
      case 'hit': this.burst(0.16, 380, 0.7, 0.55, 'lowpass', 0.3); this.tone(130, 0.18, 0.3, 'triangle', 0.5); break;
      case 'block': for (const h of [1240, 1870, 2730]) this.tone(h, 0.4, 0.08, 'triangle', 0.985); this.burst(0.08, 2600, 1, 0.3); break;
      case 'hurt': this.burst(0.25, 240, 0.8, 0.6, 'lowpass', 0.4); this.tone(90, 0.3, 0.35, 'sine', 0.6); break;
      case 'light': [523, 659, 784, 1047].forEach((h, i) => this.tone(h, 0.9, 0.09, 'sine', 1, i * 0.06)); break;
      case 'heal': [392, 523, 659].forEach((h, i) => this.tone(h, 0.8, 0.09, 'sine', 1, i * 0.09)); break;
      case 'shadow': this.tone(170, 0.8, 0.3, 'sawtooth', 0.25); this.burst(0.6, 1400, 1.2, 0.25, 'bandpass', 0.1); break;
      case 'shatter': this.burst(0.5, 3200, 0.7, 0.4, 'highpass', 0.6); [1500, 2100, 2900].forEach((h, i) => this.tone(h, 0.5, 0.06, 'triangle', 0.9, i * 0.03)); break;
      case 'stone': this.burst(2.4, 110, 1, 0.8, 'lowpass', 0.8); this.tone(48, 2.2, 0.25, 'sine', 0.85); break;
      case 'pickup': this.tone(660, 0.16, 0.1, 'triangle'); this.tone(990, 0.3, 0.09, 'triangle', 1, 0.07); break;
      case 'click': this.tone(420, 0.06, 0.07, 'triangle'); break;
      case 'page': this.burst(0.22, 2400, 0.6, 0.12, 'highpass', 0.7); break;
      case 'level': [392, 494, 587, 784].forEach((h, i) => this.tone(h, 1.3, 0.1, 'triangle', 1, i * 0.12)); break;
      case 'encounter': this.tone(73, 1.8, 0.4, 'sawtooth', 0.94); this.tone(77.8, 1.8, 0.3, 'sawtooth', 0.94); this.burst(0.9, 200, 1, 0.4, 'lowpass', 0.4); break;
    }
  }
}
