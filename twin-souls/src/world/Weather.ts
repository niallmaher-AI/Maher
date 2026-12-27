/**
 * What the weather is doing. It chooses what comes next, and eases from one kind to another over about half a minute.
 * Rain falls in the village and the city, and snow on the mountain. Like the time of day, it is for atmosphere only.
 */
import { clamp, lerp } from './Noise';
import { darkness, lookAt, mix, secondsPerHour, START_HOUR, type Climate, type Look, type Rgb } from './DayNight';

export type WeatherKind = 'clear' | 'cloud' | 'mist' | 'rain' | 'snow';
/** The part that is saved. `left` is how many seconds the present weather still has. */
export interface SkySave { hour: number; weather: WeatherKind; left: number }
/** How much there is of each thing in the air, from 0 to 1. */
export interface Air { cloud: number; mist: number; rain: number; snow: number; wind: number }

const AIR: Record<WeatherKind, Air> = {
  clear: { cloud: 0.3, mist: 0, rain: 0, snow: 0, wind: 0.2 }, cloud: { cloud: 0.62, mist: 0.1, rain: 0, snow: 0, wind: 0.45 }, mist: { cloud: 0.55, mist: 1, rain: 0, snow: 0, wind: 0 },
  rain: { cloud: 1, mist: 0.3, rain: 1, snow: 0, wind: 0.75 }, snow: { cloud: 0.92, mist: 0.35, rain: 0, snow: 1, wind: 0.6 },
};
/** How often each kind comes, as shares. */
const CHANCE: Record<Climate, Partial<Record<WeatherKind, number>>> = { village: { clear: 3, cloud: 2, mist: 1.5, rain: 2.5 }, mountain: { clear: 2, cloud: 2, mist: 1.5, snow: 3.5 }, city: { clear: 3, cloud: 2.5, mist: 1.5, rain: 2 }, quiet: { cloud: 2, mist: 1 } };
const LASTS = { least: 130, most: 250 };

export const newSky = (climate: Climate): SkySave => ({ hour: START_HOUR[climate], weather: climate === 'mountain' ? 'snow' : climate === 'quiet' ? 'cloud' : 'clear', left: 170 });
/** Repairs a saved sky, or starts a new one for games saved before there was weather. */
export function readSky(saved: unknown, climate: Climate): SkySave {
  const s = saved as Partial<SkySave> | null | undefined, ok = !!s && Number.isFinite(s.hour) && Number.isFinite(s.left) && !!s.weather && s.weather in AIR && (s.weather === 'clear' || s.weather in CHANCE[climate]);
  return ok ? { hour: s.hour!, weather: s.weather!, left: s.left! } : newSky(climate);
}
/** Never the same kind twice running, and mist likes the early morning. */
export function nextWeather(now: WeatherKind, hour: number, climate: Climate, random: () => number = Math.random): WeatherKind {
  const list = (Object.entries(CHANCE[climate]) as [WeatherKind, number][]).filter(([k]) => k !== now).map(([k, n]): [WeatherKind, number] => [k, k === 'mist' && hour > 3.5 && hour < 9 ? n * 3 : n]);
  let at = random() * list.reduce((n, [, w]) => n + w, 0); for (const [k, w] of list) if ((at -= w) < 0) return k;
  return list[list.length - 1][0];
}

/** Moves the clock and the weather on. `sky` is the saved record and is changed in place. */
export class Weather {
  air: Air = { ...AIR.clear };
  /** Rain wets things faster than they dry, and snow gathers and melts slowly. */
  wet = 0; cover = 0;
  sky: SkySave = newSky('village');
  climate: Climate = 'village';

  /** Starts from a saved game, with the ground already as wet or white as it should be. */
  begin(sky: SkySave, climate: Climate): void { this.sky = sky; this.climate = climate; this.settle(); }
  /** Jumps straight to the present weather. */
  settle(): void { this.air = { ...AIR[this.sky.weather] }; this.wet = this.air.rain; this.cover = this.climate === 'mountain' ? 0.35 + this.air.snow * 0.5 : 0; }

  /** `running` is false in menus, where time stands still. */
  update(dt: number, running: boolean): void {
    const s = this.sky;
    if (running) {
      // It is always the same time in the quiet country. Only the story moves the light there.
      if (this.climate !== 'quiet') s.hour = (s.hour + dt / secondsPerHour(s.hour)) % 24;
      if ((s.left -= dt) <= 0) { s.weather = nextWeather(s.weather, s.hour, this.climate); s.left = lerp(LASTS.least, LASTS.most, Math.random()); }
    }
    const to = AIR[s.weather], ease = 1 - Math.exp(-dt / 10);
    for (const k of Object.keys(to) as (keyof Air)[]) this.air[k] += (to[k] - this.air[k]) * ease;
    const { rain, snow } = this.air;
    this.wet += (rain - this.wet) * (1 - Math.exp(-dt / (rain > this.wet ? 18 : 70)));
    if (this.climate === 'mountain') this.cover += (0.35 + snow * 0.5 - this.cover) * (1 - Math.exp(-dt / 60)); else this.cover = 0;
  }
  get night(): number { return darkness(this.sky.hour); }
  look(): Look { return under(lookAt(this.sky.hour, this.climate), this.air, this.night); }
}

/** What cloud, mist and falling rain or snow do to the light. */
export function under(l: Look, air: Air, night: number): Look {
  const c = air.cloud, thick = clamp((c - 0.35) / 0.65), grey = (v: Rgb, k: number): Rgb => { const g = v[0] * 0.3 + v[1] * 0.59 + v[2] * 0.11; return [lerp(v[0], g * 0.90, k), lerp(v[1], g, k), lerp(v[2], g * 1.14, k)]; };
  const dull: Look = { ...l, skyColour: grey(l.skyColour, 0.6), groundColour: grey(l.groundColour, 0.6), aroundTint: grey(l.aroundTint, 0.75), around: l.around * 0.82, sunColour: grey(l.sunColour, 0.5),
    // Moonlight is never lost altogether: people and paths must stay easy to see on the darkest night.
    sun: l.sun * lerp(0.16, 0.62, night), sky: l.sky * lerp(1, 1.15, night), fogColour: grey(l.fogColour, 0.8), zenith: grey(l.zenith, 0.85), horizon: grey(l.horizon, 0.85), photo: 0, glow: l.glow * 0.08, exposure: l.exposure * lerp(1.4, 1.1, night) };
  const out = mix(l, dull, thick); out.fog *= 1 + air.mist * lerp(2.8, 1.3, night) + air.rain * 0.35 + air.snow * 0.5;
  // Moonlit mist is paler than the dark behind it, so shapes stand out against it.
  const pale = 1 + night * (air.mist * 0.9 + air.rain * 0.3 + air.snow * 0.3); out.fogColour = out.fogColour.map((v) => v * pale) as Rgb; return out;
}
