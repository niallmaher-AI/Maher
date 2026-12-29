import { readFileSync, statSync } from 'node:fs';
import { MeshoptDecoder } from 'meshoptimizer/decoder';
import { describe, expect, it } from 'vitest';
import { DIALOGUE } from '../../src/data/dialogue';
import { LOOKS, MODEL_FILES } from '../../src/player/Appearance';
import { blinkAt, gestureOf, MOODS, moodOf, soundAt, speech } from '../../src/player/Expression';
import { ballOf, planFor, readFaces, sizeOf, UNITS } from '../../src/player/Face';
import { read } from '../../src/player/People';
import { ACTIONS, STYLES } from '../../src/player/Poses';
import { speakerOf } from '../../src/story/Speaker';

const bytes = (path: string) => { const f = readFileSync(path); return f.buffer.slice(f.byteOffset, f.byteOffset + f.length) as ArrayBuffer; };
const faces = readFaces(bytes('public/assets/people/faces.bin'));

describe('faces', () => {
  it('fit every person in the game', async () => {
    await MeshoptDecoder.ready;
    for (const name of MODEL_FILES) {
      const model = read(bytes(`public/assets/people/${name}.glb`)), skin = model.pieces.find((p) => p.material.startsWith('skin'))!, size = sizeOf(faces, skin);
      expect(size, name).toBeGreaterThan(0.06); expect(size, name).toBeLessThan(0.14);
      const plan = planFor(faces, skin, size)!, has = new Set(plan.moves.map((m) => UNITS[m.unit]));
      for (const unit of ['blinkL', 'blinkR', 'open', 'press', 'pucker'] as const) expect(has.has(unit), `${name} has no ${unit}`).toBe(true);
      for (const m of plan.moves) for (const d of m.by) expect(Math.abs(d)).toBeLessThan(0.05); // Nothing moves by more than five centimetres.
      // Closing an eye brings the upper lid down.
      const blink = plan.moves.find((m) => m.unit === 0)!; let low = 0; for (let i = 1; i < blink.by.length; i += 3) low = Math.min(low, blink.by[i]); expect(low, name).toBeLessThan(-0.004);
      if (model.pieces.some((p) => p.material.startsWith('lash'))) expect(planFor(faces, model.pieces.find((p) => p.material.startsWith('lash'))!, size), name).not.toBeNull();
    }
  }, 20000);
  it('add little to the download', () => { expect(statSync('public/assets/people/faces.bin').size).toBeLessThan(150_000); });
  it('find the middle of an eye', () => {
    const p: number[] = []; for (let i = 0; i < 60; i++) { const a = i * 2.4, z = 0.3 + (i / 60) * 0.7, r = Math.sqrt(1 - z * z); p.push(0.03 + 0.012 * r * Math.cos(a), 1.6 + 0.012 * r * Math.sin(a), 0.08 + 0.012 * z); }
    const [x, y, z] = ballOf(Float32Array.from(p), p.flatMap((_, i) => (i % 3 ? [] : [i / 3]))); expect(x).toBeCloseTo(0.03, 4); expect(y).toBeCloseTo(1.6, 4); expect(z).toBeCloseTo(0.08, 4);
  });
});

describe('speech', () => {
  const lines = Object.values(DIALOGUE).flatMap((t) => Object.values(t.nodes)).filter((n) => n.who).map((n) => n.text);
  it('opens and closes the mouth for every line, and ends with it closed', () => {
    for (const text of lines) {
      const s = speech(text); if (!/[aeiou]/i.test(text)) continue;
      expect(s.some((x) => (x.shape.open ?? 0) > 0.1), text).toBe(true); expect(s.at(-1)!.shape).toEqual({}); for (let i = 1; i < s.length; i++) expect(s[i].at).toBeGreaterThanOrEqual(s[i - 1].at);
      if (text.length > 12) { const rate = text.length / s.at(-1)!.at; expect(rate, text).toBeGreaterThan(5); expect(rate, text).toBeLessThan(24); } // Letters a second. People read out loud at about 14.
    }
  });
  it('closes the lips for m, b and p', () => { const s = speech('mama'); expect(s[0].shape.press).toBeGreaterThan(0.3); expect(s[1].shape.open).toBeGreaterThan(0.2); expect(soundAt(s, 99)).toBeNull(); expect(soundAt(s, s[1].at + 0.01)!.index).toBe(1); });
  it('blinks fully and quickly', () => { expect(blinkAt(0.08)).toBe(1); expect(blinkAt(-1)).toBe(0); expect(blinkAt(0.3)).toBe(0); });
});

describe('expressions', () => {
  it('never smile at a grave', () => {
    expect(moodOf('They buried him under the wall.')).toBe('sad'); expect(moodOf('Thank you. They buried him under the wall.')).toBe('calm'); expect(moodOf('Welcome, my friend.')).toBe('warm');
    expect(moodOf('How dare you!')).toBe('angry'); expect(moodOf('There are two chairs and a table.')).toBe('calm');
    for (const m of Object.values(MOODS)) for (const w of Object.values(m)) expect(w).toBeLessThanOrEqual(1.2);
  });
  it('are chosen from the words, and most lines stay calm', () => { const lines = Object.values(DIALOGUE).flatMap((t) => Object.values(t.nodes)).filter((n) => n.who), calm = lines.filter((n) => moodOf(n.text) === 'calm').length; expect(calm / lines.length).toBeGreaterThan(0.6); expect(calm / lines.length).toBeLessThan(0.95); });
  it('do not wave a hand at every line', () => { const lines = Object.values(DIALOGUE).flatMap((t) => Object.values(t.nodes)).filter((n) => n.who), n = lines.filter((l) => gestureOf(l.text)).length / lines.length; expect(n).toBeGreaterThan(0.2); expect(n).toBeLessThan(0.6); });
});

describe('who is speaking', () => {
  const maren = { name: 'Maren' }, king = { name: 'the King' }, stranger = { name: '' };
  it('is found by name, or is the one the scene is about', () => {
    expect(speakerOf('Maren', [king, maren], king)).toBe(maren); expect(speakerOf('The King', [maren, king], maren)).toBe(king); expect(speakerOf('A voice at the gate', [maren], maren)).toBe(maren);
    expect(speakerOf('Captain Verrin', [maren], stranger)).toBe(stranger); expect(speakerOf('Kael', [maren], maren)).toBe('kael');
  });
  it('is nobody for the swords and for writing', () => { for (const w of ['Solara', 'Umbra', 'Inscription', 'Something below', undefined]) expect(speakerOf(w, [maren], maren)).toBeNull(); });
});

describe('sword styles', () => {
  it('all land at the same moment as the ordinary blows, and cover every weapon but Kael\'s', () => {
    for (const style of Object.values(STYLES)) for (const [name, action] of Object.entries(style!)) {
      const plain = ACTIONS[name as 'attack' | 'heavy']; expect(action!.frames[0][0]).toBe(plain.frames[0][0]); expect(action!.frames[1][0]).toBe(plain.frames[1][0]);
    }
    for (const l of Object.values(LOOKS)) if (l.weapon && l.weapon !== 'twin') expect(STYLES[l.weapon]?.attack, l.weapon).toBeDefined();
  });
});
