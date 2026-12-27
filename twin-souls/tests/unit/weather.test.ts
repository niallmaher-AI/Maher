import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FAIR, weathered } from '../../src/audio/Soundscape';
import { newGame } from '../../src/game/GameState';
import { parseSave } from '../../src/game/SaveManager';
import { darkness, lookAt, moonAt, secondsPerHour, sunAt } from '../../src/world/DayNight';
import { newSky, nextWeather, readSky, Weather, type WeatherKind } from '../../src/world/Weather';

describe('the time of day', () => {
  it('lasts between 20 and 30 minutes', () => { let s = 0; for (let h = 0; h < 24; h += 0.1) s += secondsPerHour(h) * 0.1; expect(s / 60).toBeGreaterThan(20); expect(s / 60).toBeLessThan(30); });
  it('has the sun up by day and the moon up in the dark', () => {
    expect(sunAt(12).height).toBeGreaterThan(40); expect(sunAt(0).height).toBeLessThan(-20); expect(darkness(12)).toBe(0); expect(darkness(0)).toBe(1);
    for (let h = 22; h < 28; h += 0.25) expect(moonAt(h).height).toBeGreaterThan(9);
  });
  it('changes smoothly, with no jump at any hour', () => {
    for (const climate of ['village', 'mountain'] as const) for (let h = 0; h < 24; h += 0.05) {
      const a = lookAt(h, climate), b = lookAt(h + 0.05, climate);
      expect(Math.abs(a.exposure - b.exposure)).toBeLessThan(0.06); expect(Math.abs(a.sun - b.sun)).toBeLessThan(0.9); expect(Math.abs(a.fogColour[2] - b.fogColour[2])).toBeLessThan(0.02);
    }
  });
});

describe('the weather', () => {
  it('rains only in the village and snows only on the mountain, and never repeats itself', () => {
    const seen = { village: new Set<WeatherKind>(), mountain: new Set<WeatherKind>() };
    for (const climate of ['village', 'mountain'] as const) { let now: WeatherKind = 'clear'; for (let i = 0; i < 400; i++) { const next = nextWeather(now, i % 24, climate); expect(next).not.toBe(now); seen[climate].add(now = next); } }
    expect([...seen.village].sort()).toEqual(['clear', 'cloud', 'mist', 'rain']); expect([...seen.mountain].sort()).toEqual(['clear', 'cloud', 'mist', 'snow']);
  });
  it('moves on in the game and stands still in menus', () => {
    const w = new Weather(), sky = newSky('village'); w.begin(sky, 'village'); w.update(10, false); expect(sky).toEqual(newSky('village')); w.update(10, true); expect(sky.hour).toBeGreaterThan(17.6); expect(sky.left).toBe(160);
  });
  it('wets the ground faster than it dries', () => {
    const w = new Weather(); w.begin({ hour: 12, weather: 'clear', left: 9999 }, 'village'); w.sky.weather = 'rain'; for (let i = 0; i < 400; i++) w.update(0.1, false); expect(w.wet).toBeGreaterThan(0.7);
    w.sky.weather = 'clear'; for (let i = 0; i < 400; i++) w.update(0.1, false); expect(w.wet).toBeGreaterThan(0.4);
  });
  it('never takes away the moonlight that shows people and paths', () => { for (const weather of ['clear', 'cloud', 'mist', 'rain'] as const) { const w = new Weather(); w.begin({ hour: 0, weather, left: 99 }, 'village'); const l = w.look(); expect(l.sun).toBeGreaterThan(3); expect(l.sky).toBeGreaterThan(2); expect(l.exposure).toBeGreaterThan(1.8); } });
});

describe('saves', () => {
  it('keep the hour and the weather', () => { const d = newGame(); d.sky = { hour: 3.5, weather: 'rain', left: 40 }; expect(parseSave(JSON.stringify(d))?.sky).toEqual(d.sky); });
  it('from before there was weather start with a new sky', () => { const { sky: _s, ...old } = newGame(); expect(parseSave(JSON.stringify(old))?.sky).toEqual(newSky('village')); });
  it('with a sky that makes no sense are repaired', () => { for (const bad of [null, 7, { hour: 'x' }, { hour: 1, left: 1, weather: 'snow' }, { hour: 1, left: 1, weather: 'lava' }]) expect(readSky(bad, 'village')).toEqual(newSky('village')); });
});

describe('the sound of the weather', () => {
  const scene = { wind: 1, leaves: 0.5, fire: 0.3 };
  it('leaves a scene alone in fair weather by day', () => { const s = weathered(scene, FAIR); expect(s).toMatchObject(scene); expect(s.rain).toBe(0); expect(s.owl).toBe(0); });
  it('has an owl by night instead of birds, but only where there are birds by day', () => { const night = { ...FAIR, night: 1 }; expect(weathered({ ...scene, birds: 1 }, night)).toMatchObject({ birds: 0, owl: 1 }); expect(weathered(scene, night).owl).toBe(0); });
});

it('time and weather are for atmosphere only: no rule of the game reads them', () => {
  const root = join(import.meta.dirname, '../../src'), files = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? files(join(d, f.name)) : [join(d, f.name)]));
  const readers = files(root).filter((f) => /\.weather\b|DayNight'|Weather'/.test(readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, ''))).map((f) => f.slice(root.length + 1).replace(/\\/g, '/')).filter((f) => !f.startsWith('world/') && !f.startsWith('audio/'));
  expect(readers.sort()).toEqual(['coop/CoopGame.ts', 'data/climates.ts', 'game/Chapters.ts', 'game/Game.ts', 'game/GameState.ts', 'game/SaveManager.ts']); // These only say which weather a place has, save it and pass it on. The game for two sets the hour of its night in the picture.
});
