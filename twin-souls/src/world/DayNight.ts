/**
 * The time of day: where the sun and moon stand, and what colour the light is. Plain arithmetic, with nothing drawn here, so
 * it can be tested quickly. Atmosphere.ts turns the answers into light, and Weather.ts adds cloud, mist, rain and snow.
 *
 * Time and weather are for atmosphere only (Niall's decision). No rule of the game may read them.
 */
import { clamp, lerp } from './Noise';

export type Rgb = [number, number, number];
export type Climate = 'village' | 'mountain' | 'city' | 'quiet';

/** How the light looks at one moment. */
export interface Look {
  /** Soft light from above and from the ground, and how strongly the photographed sky lights things. */
  sky: number; skyColour: Rgb; groundColour: Rgb; around: number; aroundTint: Rgb;
  /** The one light that casts shadows: the sun by day, the moon by night. */
  sun: number; sunColour: Rgb;
  fog: number; fogColour: Rgb; exposure: number;
  /** The painted sky: its colour overhead and near the horizon, how much of the sunset photograph shows, and the glow around the sun. */
  zenith: Rgb; horizon: Rgb; photo: number; glow: number;
}

/** What the clock moves through. Each look holds at its hour and blends into the next. */
const NIGHT: Look = {
  sky: 2.3, skyColour: [0.36, 0.47, 0.82], groundColour: [0.20, 0.23, 0.36], around: 1.0, aroundTint: [0.42, 0.62, 1.35], sun: 7, sunColour: [0.56, 0.70, 1],
  fog: 0.0105, fogColour: [0.034, 0.052, 0.098], exposure: 1.85, zenith: [0.0025, 0.005, 0.016], horizon: [0.018, 0.030, 0.064], photo: 0, glow: 0,
};
const FIRST_LIGHT: Look = {
  sky: 1.6, skyColour: [0.50, 0.55, 0.84], groundColour: [0.28, 0.26, 0.34], around: 1.7, aroundTint: [0.72, 0.80, 1.25], sun: 0.6, sunColour: [1, 0.62, 0.45],
  fog: 0.016, fogColour: [0.15, 0.145, 0.20], exposure: 1.75, zenith: [0.03, 0.055, 0.15], horizon: [0.34, 0.24, 0.26], photo: 0.55, glow: 0.7,
};
const MORNING: Look = {
  sky: 1.7, skyColour: [0.62, 0.66, 0.84], groundColour: [0.40, 0.34, 0.31], around: 2.4, aroundTint: [0.88, 0.95, 1.12], sun: 10, sunColour: [1, 0.74, 0.50],
  fog: 0.014, fogColour: [0.36, 0.34, 0.37], exposure: 1.5, zenith: [0.09, 0.17, 0.36], horizon: [0.56, 0.50, 0.48], photo: 0.45, glow: 0.75,
};
const DAY: Look = {
  sky: 1.8, skyColour: [0.62, 0.72, 0.92], groundColour: [0.42, 0.38, 0.32], around: 1.7, aroundTint: [0.82, 1, 1.32], sun: 17, sunColour: [1, 0.91, 0.76],
  fog: 0.0068, fogColour: [0.38, 0.44, 0.50], exposure: 1.2, zenith: [0.065, 0.18, 0.45], horizon: [0.44, 0.55, 0.68], photo: 0, glow: 0.22,
};
/** The sunset the first version of the game always had. */
const DUSK: Look = {
  sky: 1.7, skyColour: [0.60, 0.64, 0.82], groundColour: [0.42, 0.31, 0.25], around: 3.4, aroundTint: [1, 1, 1], sun: 7.5, sunColour: [1, 0.60, 0.33],
  fog: 0.0125, fogColour: [0.33, 0.25, 0.235], exposure: 1.75, zenith: [0.10, 0.12, 0.26], horizon: [0.62, 0.40, 0.30], photo: 1, glow: 1,
};
const LAST_LIGHT: Look = {
  sky: 1.65, skyColour: [0.50, 0.52, 0.86], groundColour: [0.28, 0.24, 0.32], around: 2, aroundTint: [0.74, 0.76, 1.2], sun: 0.6, sunColour: [1, 0.50, 0.30],
  fog: 0.0125, fogColour: [0.135, 0.105, 0.155], exposure: 1.85, zenith: [0.025, 0.035, 0.11], horizon: [0.30, 0.17, 0.19], photo: 0.6, glow: 0.8,
};
const HOURS: [hour: number, look: Look][] = [[0, NIGHT], [4.2, NIGHT], [5.4, FIRST_LIGHT], [7, MORNING], [9.5, DAY], [16.3, DAY], [18.8, DUSK], [19.6, DUSK], [20.7, LAST_LIGHT], [21.8, NIGHT], [24, NIGHT]];

/** On the mountain the same hours are colder, greyer and mistier. */
function chill(l: Look): Look {
  const cool = (c: Rgb, k = 0.55): Rgb => { const g = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return [lerp(c[0], g * 0.80, k), lerp(c[1], g * 0.98, k), lerp(c[2], g * 1.32, k)]; };
  return { ...l, sky: Math.min(1.75, l.sky), skyColour: cool(l.skyColour, 0.4), groundColour: cool(l.groundColour, 0.8).map((v) => v * 1.15) as Rgb, around: l.around * 0.62, aroundTint: cool(l.aroundTint, 0.3), sun: Math.min(4.4, l.sun * 0.55), sunColour: cool(l.sunColour, 0.4),
    fog: l.fog * 1.2, fogColour: cool(l.fogColour, 0.75), exposure: l.exposure * 0.94, zenith: cool(l.zenith, 0.3), horizon: cool(l.horizon, 0.6), photo: l.photo * 0.7, glow: l.glow * 0.45 };
}
const COLD_HOURS = HOURS.map(([h, l]): [number, Look] => [h, chill(l)]);
/** In the quiet country there is hardly any colour in the light, and nothing in the sky to say where it comes from. */
const QUIET_HOURS = COLD_HOURS.map(([h, l]): [number, Look] => { const c = chill(l); return [h, { ...c, sky: l.sky * 1.15, around: l.around * 1.2, sun: l.sun * 0.9, fog: l.fog * 0.85, exposure: l.exposure * 1.08, photo: 0, glow: 0 }]; });

export function mix(a: Look, b: Look, t: number): Look {
  const out = {} as Record<string, number | Rgb>;
  for (const k of Object.keys(a) as (keyof Look)[]) { const p = a[k], q = b[k]; out[k] = typeof p === 'number' ? lerp(p, q as number, t) : p.map((v, i) => lerp(v, (q as Rgb)[i], t)) as Rgb; }
  return out as unknown as Look;
}
export function lookAt(hour: number, climate: Climate): Look {
  const list = climate === 'mountain' ? COLD_HOURS : climate === 'quiet' ? QUIET_HOURS : HOURS, h = wrap(hour), i = Math.max(0, list.findIndex(([at]) => at > h) - 1), [from, a] = list[i], [to, b] = list[i + 1], t = clamp((h - from) / (to - from));
  return mix(a, b, t * t * (3 - 2 * t));
}
const wrap = (hour: number): number => ((hour % 24) + 24) % 24;

/** Where the sun and moon stand: hour, degrees clockwise from north, degrees above the horizon. It is midsummer in the far north. */
type Path = [hour: number, bearing: number, height: number][];
const SUN_PATH: Path = [[0, 0, -26], [4, 22, -10], [5.4, 32, 1], [7, 48, 14], [12.5, 180, 52], [18.8, 326, 19], [19.4, 330, 13], [20.7, 338, -1], [22, 350, -14], [24, 360, -26]];
const MOON_PATH: Path = [[0, 176, 50], [4.2, 262, 20], [5.6, 285, -4], [12, 360, -40], [19.8, 74, -6], [21, 96, 14], [24, 176, 50]];
function along(path: Path, hour: number): { bearing: number; height: number } {
  const h = wrap(hour), i = Math.max(0, path.findIndex(([at]) => at > h) - 1), a = path[i], b = path[i + 1], t = clamp((h - a[0]) / (b[0] - a[0]));
  const turn = ((b[1] - a[1] + 540) % 360) - 180; return { bearing: a[1] + turn * t, height: lerp(a[2], b[2], t) };
}
export const sunAt = (hour: number) => along(SUN_PATH, hour);
export const moonAt = (hour: number) => along(MOON_PATH, hour);
/** From 0 in daylight to 1 in the dark. */
export const darkness = (hour: number): number => clamp((3 - sunAt(hour).height) / 13);

/** Real seconds for one hour of the game. Dawn and dusk are the finest light, so they last longer. A whole day is about 25 minutes. */
export function secondsPerHour(hour: number): number { const h = wrap(hour); return (h > 4.5 && h < 7.5) || (h > 17.5 && h < 21) ? 90 : h > 7.5 && h < 17.5 ? 55 : 48; }
export const START_HOUR = { village: 17.6, mountain: 15, city: 18, quiet: 6.4 } as const;
