import { describe, expect, it } from 'vitest';
import { captionAt, shotAt, toWorld } from '../../src/cinema/Film';
import { FILMS } from '../../src/cinema/films';

describe.each(Object.entries(FILMS))('the film "%s"', (_, film) => {
  it('is short, starts with a picture, and has everything in order', () => {
    expect(film.seconds).toBeLessThanOrEqual(30);
    expect(film.shots[0].at).toBe(0);
    for (const list of [film.shots, film.captions, film.cues]) list.forEach((x, i) => { expect(x.at).toBeLessThan(film.seconds); if (i) expect(x.at).toBeGreaterThanOrEqual(list[i - 1].at); });
  });
  it('gives enough time to read each caption, and shows one at a time', () => {
    film.captions.forEach((c, i) => { expect(c.until - c.at).toBeGreaterThan(Math.max(1.5, c.text.length / 22)); if (i) expect(c.at).toBeGreaterThanOrEqual(film.captions[i - 1].until); });
  });
  it('holds every shot long enough to understand', () => { film.shots.forEach((s, i) => expect((film.shots[i + 1]?.at ?? film.seconds) - s.at).toBeGreaterThan(2)); });
});

describe('film arithmetic', () => {
  it('finds the shot and the caption for a moment', () => {
    const f = FILMS.guardian, second = f.shots[1];
    expect(shotAt(f, 0).shot).toBe(f.shots[0]); expect(shotAt(f, second.at).shot).toBe(second); expect(shotAt(f, second.at).k).toBe(0); expect(shotAt(f, 999).k).toBe(1);
    expect(captionAt(f, f.captions[0].at)).toBe(f.captions[0]); expect(captionAt(f, 0)).toBeNull();
  });
  it('places things in front of someone, whichever way they face', () => {
    const p = toWorld([0, 1, 2], { x: 10, y: 5, z: 10, yaw: Math.PI / 2 }); expect(p.x).toBeCloseTo(12); expect(p.y).toBe(6); expect(p.z).toBeCloseTo(10);
    expect(toWorld([1, 0, 0], { x: 0, y: 0, z: 0, yaw: 0 }).x).toBeCloseTo(1);
  });
});
