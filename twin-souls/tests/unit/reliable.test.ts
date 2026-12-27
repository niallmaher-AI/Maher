/** What must hold when something goes wrong: no lost saves, no keys that stay down, and a way back. */
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { newGame } from '../../src/game/GameState';
import { Steps } from '../../src/game/Steps';
import { ago, BAD_FRAMES, describe as inWords, FORGOTTEN, Trouble } from '../../src/game/Trouble';
import { CollisionWorld } from '../../src/world/CollisionWorld';

const store = new Map<string, string>(); let room = Infinity;
const localStorage = { getItem: (k: string) => store.get(k) ?? null, removeItem: (k: string) => { store.delete(k); }, setItem: (k: string, v: string) => { const used = [...store].filter(([n]) => n !== k).reduce((n, [, t]) => n + t.length, 0); if (used + v.length > room) throw new Error('full'); store.set(k, v); } };
Object.assign(globalThis, { localStorage, window: { localStorage, addEventListener: () => {} } });
const { SaveManager, OLDER_BY } = await import('../../src/game/SaveManager');
const KEY = 'twin-souls.save.v1';

describe('saved games', () => {
  beforeEach(() => { store.clear(); room = Infinity; vi.useFakeTimers(); vi.setSystemTime(1e12); });
  const save = (gold: number) => { const d = newGame(); d.gold = gold; return new SaveManager().save(d); }, later = () => vi.advanceTimersByTime(OLDER_BY + 1000);

  it('keeps an older copy a few minutes behind the newest', () => {
    save(1); later(); save(2); expect(new SaveManager().load(1)!.gold).toBe(2); expect(new SaveManager().earlier(1)!.gold).toBe(1);
    for (let i = 3; i < 60; i++) { vi.advanceTimersByTime(30000); save(i); const behind = Date.now() - new SaveManager().earlier(1)!.savedAt; expect(behind).toBeGreaterThanOrEqual(i > 8 ? OLDER_BY : 0); expect(behind).toBeLessThan(OLDER_BY * 2.5); }
  });
  it('opens the older copy when the newest is damaged', () => { save(1); later(); save(2); store.set(KEY, store.get(KEY)!.slice(0, 200)); expect(new SaveManager().load(1)!.gold).toBe(1); });
  it('never puts a save that cannot be opened in the place of one that can', () => {
    save(5); const bad = newGame(); bad.gold = 6; bad.player.x = NaN; expect(new SaveManager().save(bad)).toBe(false); expect(new SaveManager().load(1)!.gold).toBe(5);
  });
  it('gives up the older copy, not the newest, when there is no room for both', () => { save(1); room = store.get(KEY)!.length * 1.5; later(); expect(save(2)).toBe(true); expect(new SaveManager().load(1)!.gold).toBe(2); });
  it('forgets both copies for a new game', () => { save(1); later(); save(2); const m = new SaveManager(); m.clear(1); expect(m.load(1)).toBe(null); });
});

describe('faults', () => {
  it('goes back only after many bad pictures in a row', () => {
    const t = new Trouble(); for (let i = 0; i < BAD_FRAMES - 1; i++) expect(t.badFrame()).toBe(false); t.goodFrame();
    for (let i = 0; i < BAD_FRAMES - 1; i++) expect(t.badFrame()).toBe(false); expect(t.badFrame()).toBe(true);
  });
  it('finds a scene that waits for nothing, but not one that is merely slow', () => {
    const t = new Trouble(); for (let s = 0; s < FORGOTTEN - 0.6; s += 0.5) expect(t.forgotten(true, 0.5)).toBe(false); expect(t.forgotten(false, 0.5)).toBe(false);
    let n = 0; while (!t.forgotten(true, 0.5)) n++; expect(n * 0.5).toBeCloseTo(FORGOTTEN - 0.5);
  });
  it('does not go round in circles', () => { const t = new Trouble(); expect([0, 10, 20, 30, 40].map((s) => t.mayGoBack(s))).toEqual([true, true, true, false, true]); expect([0, 200, 400, 600, 800].map((s) => new Trouble().mayGoBack(s))).not.toContain(false); });
  it('writes each fault down once', () => { const t = new Trouble(), e = new TypeError('no such thing'); expect(t.report('in a test', e)).toContain('TypeError: no such thing'); expect(t.report('in a test', e)).toBe(null); expect(inWords('odd')).toBe('odd'); });
  it('says how old a save is', () => { expect([10, 70, 600, 7200, 3 * 86400].map((s) => ago(0, s * 1000))).toEqual(['less than a minute ago', 'a minute ago', '10 minutes ago', '2 hours ago', '3 days ago']); });
});

describe('getting out of a corner', () => {
  it('goes back along the way that was walked, further each time', () => {
    const s = new Steps(); for (let x = 0; x <= 10; x += 0.5) s.walked({ x, y: 0, z: 0, grounded: true }); const at = { x: 10, y: 0, z: 0 };
    expect(s.last(at, () => true)!.x).toBe(6); expect(s.last(at, () => true)!.x).toBe(4); expect(s.last(at, (p) => p.x < 1)!.x).toBe(0); expect(s.last(at, () => true)).toBe(null);
  });
  it('notices keys that work against each other, and a player who gets nowhere', () => {
    const none = { forward: false, back: false, left: false, right: false }, s = new Steps(), p = { x: 0, y: 0, z: 0 }, hold = (seconds: number, keys: Partial<typeof none>, yaw = 0, moving = 0) => { const said = []; for (let t = 0; t < seconds; t += 0.1) { p.x += moving * 0.1; const r = s.trying(0.1, { ...none, ...keys }, yaw, p); if (r) said.push(r); } return said; };
    expect(hold(2, { forward: true, back: true })).toEqual([]); expect(hold(1, { forward: true, back: true })).toEqual(['keys']);
    expect(hold(20, { forward: true })).toEqual([]); // Only walking against a wall
    s.clear(); expect([...hold(2, { forward: true }), ...hold(2, { back: true }), ...hold(2, { left: true })]).toEqual(['caught']);
    s.clear(); expect([...hold(2, { forward: true }, 0, 3), ...hold(2, { back: true }, 0, 3), ...hold(2, { left: true }, 0, 3)]).toEqual([]);
  });
  it('remembers no place in the air', () => { const s = new Steps(); s.walked({ x: 0, y: 3, z: 0, grounded: false }); expect(s.last({ x: 9, y: 0, z: 0 }, () => true)).toBe(null); });
});

describe('a place that has been taken down', () => {
  it('leaves nothing to walk into', () => {
    const c = new CollisionWorld(); c.addBox(0, 0, 2, 2, 0, 0, 3); const { count } = c.since(); c.addBox(20, 0, 2, 2, 0, 0, 3); c.addFloor(20, 30, 0, 9, 1); c.addHole(40, 50, 0, 9, true);
    const { parts } = c.since(count); expect(parts).toHaveLength(3); c.remove(parts);
    expect(c.push(20.5, 0, 0, 0.3).hit).toBe(false); expect(c.push(0.5, 0, 0, 0.3).hit).toBe(true); expect([c.boxes.length, c.floors.length, c.holes.length]).toEqual([1, 0, 0]);
  });
});
