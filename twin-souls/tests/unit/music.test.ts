import { expect, it } from 'vitest';
import { pitch, readBar, SCORE } from '../../src/audio/Music';

it('every bar of music has six beats and only real notes', () => {
  for (const { tune, bass } of SCORE) {
    if (tune) { expect(tune).toHaveLength(bass.length); for (const bar of tune) { const notes = readBar(bar); expect(notes.reduce((n, x) => n + x.length, 0), bar).toBe(6); notes.forEach((x) => x.note !== '-' && pitch(x.note)); } }
    bass.forEach((b) => b !== '-' && pitch(b));
  }
  expect(pitch('A4')).toBe(440); expect(pitch('A3')).toBe(220);
});
