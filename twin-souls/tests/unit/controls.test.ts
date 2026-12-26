import { beforeEach, describe, expect, it } from 'vitest';
import { ACTIONS, Controls } from '../../src/game/Controls';

const store = new Map<string, string>();
(globalThis as Record<string, unknown>).localStorage = { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => store.set(k, v) };

describe('changing the controls', () => {
  beforeEach(() => store.clear());
  it('gives an action a new key and remembers it', () => {
    new Controls().assign('sprint', 'KeyF', 'f');
    const c = new Controls();
    expect(c.matches('sprint', 'KeyF')).toBe(true); expect(c.matches('sprint', 'ShiftLeft')).toBe(false); expect(c.label('sprint')).toBe('F');
  });
  it('swaps when the key is taken, so no action is left without one', () => {
    const c = new Controls(); c.assign('map', 'KeyE', 'e');
    expect(c.matches('map', 'KeyE')).toBe(true); expect(c.matches('interact', 'KeyM')).toBe(true); expect(c.matches('interact', 'KeyE')).toBe(false);
  });
  it('refuses keys the game or the browser needs', () => {
    const c = new Controls(); for (const k of ['Escape', 'Digit1', 'Enter', 'ControlLeft', 'MetaLeft', 'F5']) expect(c.assign('jump', k).ok, k).toBe(false);
    expect(c.matches('jump', 'Space')).toBe(true);
  });
  it('treats both Shift keys as one, and frees an arrow key given another job', () => {
    const c = new Controls(); expect(c.matches('sprint', 'ShiftRight')).toBe(true); expect(c.matches('forward', 'ArrowUp')).toBe(true);
    c.assign('map', 'ArrowUp'); expect(c.matches('forward', 'ArrowUp')).toBe(false); expect(c.label('map')).toBe('Up');
  });
  it('ignores a damaged record and can be reset', () => {
    store.set('twin-souls.controls', '{"map":{"code":"KeyE","label":"E"}}'); let c = new Controls(); expect(c.matches('interact', 'KeyE')).toBe(true); expect(c.matches('map', 'KeyM')).toBe(true);
    store.set('twin-souls.controls', 'nonsense'); c = new Controls(); c.assign('jump', 'Mouse2'); expect(c.label('jump')).toBe('Right mouse'); c.reset();
    for (const a of ACTIONS) expect(c.matches(a.id, a.code)).toBe(true);
  });
  it('writes the chosen key into sentences', () => { const c = new Controls(); c.assign('inventory', 'KeyB', 'b'); expect(c.fill('Open it ({inventory}). {other}')).toBe('Open it (B). {other}'); });
});

describe('controls added later', () => {
  it('keeps the player\'s own keys, and gives the new action a free one', () => {
    store.set('twin-souls.controls', '{"map":{"code":"KeyB","label":"B"}}'); const c = new Controls();
    expect(c.matches('map', 'KeyB')).toBe(true); expect(c.matches('build', 'KeyB')).toBe(false);
    expect(new Set(ACTIONS.map((a) => c.label(a.id))).size).toBe(ACTIONS.length); store.clear();
  });
});
