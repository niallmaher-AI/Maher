import { expect, it } from 'vitest';
import { pitch } from '../../src/audio/Instruments';
import { readBar } from '../../src/audio/Music';
import { pieceFor, sceneFor, SCORES } from '../../src/audio/scores';
import { MOMENTS } from '../../src/audio/scores/moments';
import type { Piece } from '../../src/audio/scores/types';

const scenes = Object.values(MOMENTS), pieces = [...SCORES.flatMap((s) => [...Object.values(s.music), s.combat]), ...scenes], exploring = [...SCORES.flatMap((s) => Object.values(s.music)), ...scenes];
const beats = (p: Piece) => 60 / (p.eighth * 2);

it('every bar of music has six beats and only real notes', () => {
  for (const p of pieces) {
    p.drone.forEach(pitch);
    for (const { tune, bass } of p.sections) {
      if (tune) { expect(tune).toHaveLength(bass.length); for (const bar of tune) { const notes = readBar(bar); expect(notes.reduce((n, x) => n + x.length, 0), bar).toBe(6); notes.forEach((x) => x.note !== '-' && pitch(x.note)); } }
      bass.forEach(pitch);
    }
  }
  expect(pitch('A4')).toBe(440); expect(pitch('A3')).toBe(220);
});
it('music for exploring stays slow, without drums, and no tune goes high', () => {
  for (const p of exploring) { expect(beats(p)).toBeLessThanOrEqual(70); expect(p.sections.some((s) => s.drum)).toBe(false); }
  for (const p of pieces) for (const s of p.sections) s.tune?.flatMap(readBar).forEach((x) => { if (x.note !== '-') expect(pitch(x.note)).toBeLessThan(700); });
});
it('each chapter has tunes and background sounds of its own, and a missing chapter or place is never silent', () => {
  const tunes = [...SCORES.map((s) => [...Object.values(s.music), s.combat]), ...scenes.map((p) => [p])].map((all) => new Set(all.flatMap((p) => p.sections.flatMap((x) => (x.tune ? [x.tune.join()] : [])))));
  tunes.forEach((a, i) => tunes.slice(i + 1).forEach((b) => expect([...a].filter((x) => b.has(x))).toEqual([])));
  for (const chapter of [1, 2, 3, 9]) for (const place of ['surface', 'peace', 'mountain', 'tunnels', 'sanctuary'] as const) { expect(pieceFor(chapter, place, false).sections.length).toBeGreaterThan(0); expect(Object.keys(sceneFor(chapter, place)).length).toBeGreaterThan(0); }
});
