/**
 * The look of a fight must never change how it plays. These tests run the real CombatStage with a pretend world and a clock
 * that goes in steps of a thousandth of a second, and compare each moment with what it was before the effects were made.
 */
import { NullEngine, Scene, TransformNode, Vector3 } from '@babylonjs/core';
import { describe, expect, it, vi } from 'vitest';
import type { CombatEvent } from '../../src/combat/CombatTurn';
import { CombatStage } from '../../src/combat/CombatStage';
import { Effects } from '../../src/combat/Effects';
import { between, FAST, SLOW, strength } from '../../src/combat/Trail';
import { Clock } from '../../src/game/Clock';

const DT = 0.001;
/** Plays one event and returns when each thing happened, in seconds. `lands` is the moment the ring closes. */
async function play(e: CombatEvent, press: number | null = 0) {
  const clock = new Clock(), log: Record<string, number> = {}, note = (what: string) => { log[what] ??= Math.round(clock.now * 1000) / 1000; };
  const model = () => ({ height: 1.8, root: {}, guard: false, clear: () => {}, drawWeapons: () => {}, play: (a: string) => note(a) });
  const mover = (z: number) => ({ x: 0, y: 0, z, yaw: 0, model: model(), place(x: number, _y: number, to: number) { this.x = x; this.z = to; } });
  const kael = model(), player = mover(0), foe = mover(3.2), ui: Record<string, unknown> = {}; let lands = 0, pressed = false;
  const combatUI = Object.assign(ui, { onPress: null as null | (() => void), ring: { show: (_x: number, _y: number, left: number) => { lands ||= clock.now + left; }, hide: () => {} }, float: () => {}, say: () => {}, setFoe: () => {}, setHealth: () => {} });
  const game = { clock, combatUI, kael, player, audio: { play: (n: string) => { if (n === 'swing' || n === 'cleave') note('swing'); }, hush: () => {} }, hud: { hurt: () => {} }, settings: { timingHelp: 'off', difficulty: 'normal', timingSound: false }, camera: { bump: () => {}, lean: () => {}, camera: {} }, story: {}, world: { atmosphere: { burst: () => {} } }, scene: {} };
  const stage = new CombatStage(game as never) as unknown as { play: (e: CombatEvent, actors: unknown[], c: unknown) => Promise<unknown>; screen: () => unknown; effects?: unknown };
  stage.screen = () => ({ x: 0.5, y: 0.5 }); stage.effects = new Proxy({}, { get: () => () => {} });
  const random = vi.spyOn(Math, 'random').mockReturnValue(0); let done = false; const combat = { alive: () => true, enemies: [{ def: {}, intent: {} }] };
  void stage.play(e, [foe], combat).then(() => { done = true; });
  for (let i = 0; i < 5000 && !done; i++) {
    clock.advance(DT); for (let k = 0; k < 8; k++) await Promise.resolve();
    if (press !== null && !pressed && lands && clock.now >= lands + press) { pressed = true; combatUI.onPress?.(); for (let k = 0; k < 8; k++) await Promise.resolve(); }
  }
  random.mockRestore(); return { ...log, lands: Math.round(lands * 1000) / 1000, end: Math.round(clock.now * 1000) / 1000 } as Record<string, number>;
}

describe('the timing of a blow', () => {
  const cases: [string, CombatEvent, number, number, number][] = [
    // What, the event, when the swing starts, when the ring closes, and when it is over. Measured before there were any effects.
    ['Kael, plain', { t: 'player', anim: 'attack', target: 0, timed: true }, 0.6, 0.95, 0.95],
    ['Kael, Umbra', { t: 'player', anim: 'umbra', target: 0, timed: true }, 0.55, 1.2, 1.2],
    ['Kael, Eclipse', { t: 'player', anim: 'eclipse', target: 0, timed: true }, 1, 1.65, 1.8],
    ['an enemy, plain', { t: 'enemy', enemy: 0, heavy: false, blow: 1, of: 1, timed: true } as CombatEvent, 0.58, 0.95, 0.95],
    ['an enemy, heavy', { t: 'enemy', enemy: 0, heavy: true, blow: 1, of: 1, timed: true } as CombatEvent, 0.57, 1.25, 1.25],
    ['an enemy, second of two', { t: 'enemy', enemy: 0, heavy: false, blow: 2, of: 2, timed: true } as CombatEvent, 0.25, 0.62, 0.62],
  ];
  it.each(cases)('%s: lands exactly when it did before', async (_name, e, swing, lands, end) => {
    const r = await play(e);
    expect(r.swing).toBeCloseTo(swing, 2); expect(r.lands).toBeCloseTo(lands, 2); expect(r.end).toBeCloseTo(end, 2);
  });
  it.each([
    ['Solara', { t: 'player', anim: 'solara', target: 0 }, 0.75], ['a dash', { t: 'player', anim: 'dash' }, 0.5],
    ['a hit on an enemy', { t: 'enemyHurt', enemy: 0, amount: 9, health: 5, kind: 'steel', weak: false }, 0.42], ['a hit on Kael', { t: 'playerHurt', health: 50, amount: 9, result: 'hit', grade: 'ordinary' }, 0.45], ['a block', { t: 'playerHurt', health: 50, amount: 3, result: 'blocked', grade: 'perfect' }, 0.45],
  ] as [string, CombatEvent, number][])('%s: takes as long as before', async (_name, e, seconds) => { expect((await play(e, null)).end).toBeCloseTo(seconds, 2); });
});

describe('the hold when a blow lands', () => {
  const air = () => ({ dimmed: 0, lights: [] as object[], addLight(x: number, y: number, z: number, colour: unknown, intensity: number, range: number) { const l = { x, y, z, colour, intensity, range }; this.lights.push(l); return l; }, removeLight(l: object) { this.lights.splice(this.lights.indexOf(l), 1); } });
  it('nearly stops the figures, briefly, and then lets them go', () => {
    const fx = new Effects(new Scene(new NullEngine()), air() as never); expect(fx.pace).toBe(1);
    fx.land(0.09); expect(fx.pace).toBeLessThan(0.1); for (let i = 0; i < 6; i++) fx.update(1 / 60); expect(fx.pace).toBe(1);
  });
  it('leaves no lamp and no darkness behind when a fight is over', () => {
    const a = air(), fx = new Effects(new Scene(new NullEngine()), a as never); fx.begin({ x: 0, y: 3, z: 0 }, 6); fx.begin({ x: 0, y: 3, z: 0 }, 6); expect(a.lights).toHaveLength(1);
    a.dimmed = 0.5; fx.end(); expect(a.lights).toHaveLength(0); expect(a.dimmed).toBe(0);
  });
});

describe('the arc of a sword', () => {
  it('shows only fast strokes, and fades', () => {
    expect(strength({ age: 0, speed: SLOW }, 0.2)).toBe(0); expect(strength({ age: 0, speed: FAST }, 0.2)).toBe(1);
    expect(strength({ age: 0.1, speed: FAST }, 0.2)).toBeLessThan(0.5); expect(strength({ age: 0.2, speed: FAST }, 0.2)).toBe(0);
  });
  it('is a smooth curve through the places where the blade was', () => {
    const p = [0, 1, 2, 3].map((x) => new Vector3(x, x * x, 0)), at = (t: number) => between(p[0], p[1], p[2], p[3], t, new Vector3());
    expect(at(0).y).toBeCloseTo(1); expect(at(1).y).toBeCloseTo(4); expect(at(0.5).y).toBeCloseTo(2.25);
  });
  it('is drawn for a swing and gone soon afterwards', () => {
    const scene = new Scene(new NullEngine()), fx = new Effects(scene, { dimmed: 0 } as never), body = new TransformNode('body', scene), hand = new TransformNode('handR', scene); hand.parent = body;
    fx.swing(body, 'steel', 0.3); const trail = () => scene.meshes.filter((m) => m.name === 'sword-trail'); expect(trail()).toHaveLength(1);
    let seen = false; for (let i = 0; i < 18; i++) { hand.rotation.x += 0.6; fx.update(1 / 60); seen ||= trail().some((m) => m.isEnabled()); }
    expect(seen).toBe(true); for (let i = 0; i < 30; i++) fx.update(1 / 60); expect(trail()).toHaveLength(0);
  });
});
