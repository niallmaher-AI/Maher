import { describe, expect, it } from 'vitest';
import { AutoQuality, LAST_STEP } from '../../src/game/AutoQuality';
import { good, report, speedOf } from '../../src/game/SpeedTest';
import { levelFor, REACH } from '../../src/world/Detail';

/** A pretend computer: `speed` says how many pictures a second it draws at each step. */
const play = (auto: AutoQuality, speed: (step: number) => number, seconds: number) => { let changes = 0; for (let t = 0; t < seconds;) { const dt = 1 / speed(auto.step); if (auto.frame(dt)) changes++; t += dt; } return changes; };

describe('automatic quality', () => {
  it('leaves a fast computer alone', () => { const a = new AutoQuality(); expect(play(a, () => 60, 600)).toBe(0); expect(a.step).toBe(0); });
  it('gives up only as much as is needed', () => { const a = new AutoQuality(); play(a, (s) => 40 + s * 7, 60); expect(a.step).toBe(2); });
  it('takes quality back when things go well', () => { const a = new AutoQuality(4); play(a, () => 60, 400); expect(a.step).toBe(0); });
  it('soon stops trying what does not work', () => { const a = new AutoQuality(3), first = play(a, (s) => (s < 3 ? 40 : 60), 300), later = play(a, (s) => (s < 3 ? 40 : 60), 300); expect(a.step).toBe(3); expect(later).toBeLessThan(first); });
  it('gives the picture back when something else holds the speed down', () => { const a = new AutoQuality(); play(a, () => 30.5, 120); expect(a.step).toBe(0); });
  it('does the same for a screen that is held down at the last step', () => { const a = new AutoQuality(LAST_STEP - 1); play(a, () => 30.5, 120); expect(a.step).toBe(LAST_STEP - 1); });
  it('takes no notice of a pause', () => { const a = new AutoQuality(); for (let i = 0; i < 50; i++) a.frame(2); expect(a.step).toBe(0); });
  it('bears with a damaged setting', () => { expect(new AutoQuality(NaN).step).toBe(0); expect(new AutoQuality(99).step).toBe(LAST_STEP); });
});

describe('the speed test', () => {
  it('works out the average and the slowest moments', () => {
    const s = speedOf([...Array(95).fill(1 / 60), ...Array(5).fill(1 / 20)]); expect(s.slowest).toBe(20); expect(s.average).toBeCloseTo(100 / (95 / 60 + 5 / 20), 1); expect(good(s)).toBe(false);
  });
  it('reports without naming the places or the player', () => {
    const text = report({ when: '', computer: 'Test card', screen: '100 by 100', places: [{ name: 'Place 1', average: 60, slowest: 50 }], step: 0, then: { average: 60, slowest: 50 } });
    expect(text).toContain('Place 1: 60 on average, 50 at the slowest'); expect(text).toContain('best quality runs well');
  });
});

describe('the detail of people', () => {
  it('grows simpler with distance, and does not flicker on the line', () => {
    expect([2, REACH[0] + 1, REACH[1] + 1].map((d) => levelFor(d, 0))).toEqual([0, 1, 2]);
    expect(levelFor(REACH[0] - 0.2, 1)).toBe(1); expect(levelFor(REACH[0] - 0.2, 0)).toBe(0); expect(levelFor(REACH[1] - 0.5, 2)).toBe(2);
  });
  it('changes sooner where the computer needs help', () => { expect(levelFor(REACH[0] * 0.7, 0, 0.6)).toBe(1); });
});
