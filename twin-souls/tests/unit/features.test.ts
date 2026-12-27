import { describe, expect, it } from 'vitest';
import { CombatManager, type CombatPlayer } from '../../src/combat/CombatManager';
import { guardianRule, lostVillagerRule, vigilRule, wrathRule, type EncounterRule } from '../../src/combat/EncounterRules';
import { gradePress, timingWindow } from '../../src/combat/Timing';
import { TIMING, TIMING_TICKS, type Difficulty, type Grade } from '../../src/data/balance';
import { ENEMIES } from '../../src/data/enemies';
import { RECAP } from '../../src/data/recap';
import { Controls, padFamily } from '../../src/game/Controls';
import { nextSpot, stick } from '../../src/game/Gamepad';
import { GameState, newGame } from '../../src/game/GameState';
import { Notes, notesFile, type Note, type NoteKind } from '../../src/game/Notes';
import { parseBackup } from '../../src/game/SaveManager';
import { pullText } from '../../src/game/SwordsPull';
import { Inventory } from '../../src/inventory/Inventory';
import { SpiritEnergy } from '../../src/magic/SpiritEnergy';
import { TwinSouls } from '../../src/magic/TwinSouls';
import { PlayerStats } from '../../src/player/PlayerStats';
import { storySoFar } from '../../src/story/Recap';

/** A fight with one enemy that is about to use its heavy attack. */
function heavyFight(enemy = 'forsaken_soldier', rule: EncounterRule = {}, difficulty: Difficulty = 'normal') {
  const state = new GameState(), inventory = new Inventory(state); state.set('swords_stirred');
  const player: CombatPlayer = { stats: new PlayerStats(state, inventory), energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) };
  const c = new CombatManager([enemy], player, rule, () => 0.5, undefined, () => difficulty), e = c.enemies[0];
  e.health = e.maxHealth = 200; e.intent = ENEMIES[enemy].moves.find((m) => m.heavy)!;
  /** Plays one action and says what it cost Kael. Enemy blows are never blocked. */
  const act = (id: string, own: Grade = 'ordinary') => { const before = player.stats.health; const events = c.act(id, 0, (ev) => (ev.t === 'player' ? own : 'ordinary')); return { lost: before - player.stats.health, how: events.find((ev) => ev.t === 'interrupted') }; };
  return { c, act, player };
}

describe('breaking a heavy attack', () => {
  it('is done by either sword\'s power, and costs the enemy its turn', () => {
    for (const id of ['umbra_whisper', 'solara_whisper']) {
      const { c, act } = heavyFight(), r = act(id);
      expect(r.how).toMatchObject({ how: 'broken' }); expect(r.lost).toBe(0);
      expect(c.enemies[0].interrupted).toBeUndefined(); expect(c.enemies[0].intent.heavy).toBeFalsy(); // It is over, and the next attack is not heavy.
    }
  });
  it('is half done by a perfect plain strike, and not at all by a good one', () => {
    const plain = heavyFight().act('attack', 'good'), perfect = heavyFight().act('attack', 'perfect');
    expect(plain.how).toBeUndefined(); expect(perfect.how).toMatchObject({ how: 'weakened' });
    expect(perfect.lost).toBeGreaterThan(0); expect(perfect.lost).toBeLessThan(plain.lost * 0.6);
  });
  it('works once on each enemy. After that it is braced, and a power only weakens the blow. On Story it always works', () => {
    const again = (d: Difficulty, id: string, grade: Grade = 'ordinary') => { const f = heavyFight('forsaken_soldier', {}, d); f.act('umbra_whisper'); f.player.stats.heal(999); f.player.energy.gain('hit'); f.player.energy.spend(-60); f.c.enemies[0].intent = ENEMIES.forsaken_soldier.moves.find((m) => m.heavy)!; return { advice: f.c.advice(), ...f.act(id, grade) }; };
    const r = again('normal', 'umbra_whisper'); expect(r.advice).toMatch(/learned/); expect(r.how).toMatchObject({ how: 'weakened' }); expect(r.lost).toBeGreaterThan(0);
    expect(again('normal', 'attack', 'perfect').how).toBeUndefined(); expect(again('story', 'umbra_whisper').how).toMatchObject({ how: 'broken' });
  });
  it('matters, because timing alone hardly slows a heavy blow. With Defend, it counts in full', () => {
    const lost = (id: string, g: Grade) => { const { c, player } = heavyFight(), before = player.stats.health; c.act(id, 0, (ev) => (ev.t === 'enemy' ? g : 'ordinary')); return before - player.stats.health; };
    expect(lost('attack', 'perfect')).toBeGreaterThan(lost('attack', 'ordinary') * 0.6); expect(lost('defend', 'perfect')).toBeLessThan(lost('defend', 'ordinary') * 0.6);
  });
  it('does nothing to an ordinary attack', () => {
    const { c, act } = heavyFight(); c.enemies[0].intent = ENEMIES.forsaken_soldier.moves[0];
    const r = act('umbra_whisper'); expect(r.how).toBeUndefined(); expect(r.lost).toBeGreaterThan(0); expect(heavyFight().c.advice()).toMatch(/breaks it/);
  });
  it('is not possible in the story fights that depend on heavy blows', () => {
    for (const rule of [lostVillagerRule({ startingGrip: 100, hasKeepsake: false }), vigilRule(), wrathRule(), guardianRule()]) expect(heavyFight('forsaken_soldier', rule).act('umbra_whisper').how).toBeUndefined();
  });
});

describe('a group of enemies', () => {
  it('fights harder once one has fallen, except on Story', () => {
    const lost = (d: Difficulty, fallen: boolean) => {
      const state = new GameState(), inventory = new Inventory(state), stats = new PlayerStats(state, inventory), c = new CombatManager(['kingsman', 'kingsman'], { stats, energy: new SpiritEnergy(state, inventory), inventory, souls: new TwinSouls(state) }, {}, () => 0.5, undefined, () => d);
      if (fallen) c.enemies[1].health = 0; for (const e of c.enemies) e.intent = ENEMIES.kingsman.moves[0]; const events = c.act('attack', 0); return events.find((e) => e.t === 'playerHurt')!.amount;
    };
    expect(lost('normal', true)).toBeGreaterThan(lost('normal', false)); expect(lost('story', true)).toBe(lost('story', false));
  });
});

describe('timing help', () => {
  it('gives more time without changing the difficulty', () => {
    for (const d of ['story', 'normal', 'hard'] as Difficulty[]) { expect(timingWindow(d, 'wide').good).toBeGreaterThan(timingWindow(d).good); expect(timingWindow(d, 'wide').good).toBeLessThan(TIMING.quickLead); }
    expect(gradePress(0.22, 'normal').grade).toBe('ordinary'); expect(gradePress(0.22, 'normal', 'wide').grade).toBe('good');
  });
  it('ticks at an even pace that ends on the blow', () => { const [a, b] = TIMING_TICKS; expect(a - b).toBeCloseTo(b); expect(a).toBeLessThan(TIMING.quickLead); });
});

describe('the story so far', () => {
  it('tells only what has happened in this chapter, latest last', () => {
    const save = newGame(); expect(storySoFar(save)).toEqual({ events: [], choices: [] });
    Object.assign(save.flags, { trial_unity: true, reached_square: true, m_ravine: true }); save.decisions.push({ id: 'a', text: 'One.' });
    expect(storySoFar(save).events).toHaveLength(2); expect(storySoFar(save).events[1]).toMatch(/Guardian/); expect(storySoFar(save).choices).toEqual(['One.']);
    save.chapter = 2; expect(storySoFar(save).events).toEqual([RECAP.find((r) => r.flag === 'm_ravine')!.text]);
  });
});

describe('backups', () => {
  const file = (saves: unknown[], game = 'the-twin-souls') => JSON.stringify({ game, saves });
  it('are read back whole', () => { const s = newGame(); s.gold = 41; expect(parseBackup(file([s]))![0].gold).toBe(41); });
  it('are refused if anything in them is wrong', () => {
    for (const bad of ['', 'null', '[]', file([]), file([newGame()], 'another'), file([newGame(), { version: 1 }]), file([{ ...newGame(), inventory: null }]), file([{ ...newGame(), chapter: 99 }]), file([{ ...newGame(), decisions: 'x' }])]) expect(parseBackup(bad)).toBeNull();
  });
});

describe('the pull of the swords', () => {
  it('says how far, and whether up or down', () => { expect(pullText(3, 0)).toMatch(/right here/); expect(pullText(5, -7)).toMatch(/beneath/); expect(pullText(60, -7)).toMatch(/below/); expect(pullText(60, 9)).toMatch(/higher/); });
});

describe('game controllers', () => {
  it('ignores a stick at rest, keeps its full range, and never exceeds it', () => {
    expect(stick(0.1, -0.1)).toEqual({ x: 0, y: 0 });
    expect(stick(1, 0).x).toBeCloseTo(1); expect(Math.hypot(stick(1, 1).x, stick(1, 1).y)).toBeCloseTo(1);
    expect(stick(0.5, 0).x).toBeGreaterThan(0.3); expect(stick(0.5, 0).x).toBeLessThan(0.5);
  });
  it('moves to the nearest entry in a direction', () => {
    const grid = [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 0, y: 40 }, { x: 100, y: 40 }];
    expect(nextSpot(grid, 0, 'right')).toBe(1); expect(nextSpot(grid, 0, 'down')).toBe(2); expect(nextSpot(grid, 3, 'up')).toBe(1); expect(nextSpot(grid, 0, 'left')).toBe(-1);
  });
  it('knows the three makers, and keeps the player\'s own keys', () => {
    expect(padFamily('Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 0b13)')).toBe('xbox');
    expect(padFamily('Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)')).toBe('playstation');
    expect(padFamily('Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)')).toBe('nintendo');
    const c = new Controls(); c.usePad('playstation'); expect(c.label('jump')).toBe('Cross'); expect(c.keyLabel('jump')).toBe('Space'); expect(c.fill('{interact}')).toBe('Square');
    c.usePad(null); expect(c.label('jump')).toBe('Space');
  });
});

describe('a tester\'s notes', () => {
  const note = (kind: NoteKind, text: string): Note => ({ kind, text, at: '2026-12-26T22:00:00.000Z', chapter: 1, place: 'near the well', spot: [1, 0, -2], doing: 'exploring', objective: 'Find a way down', level: 2, minutes: 9, difficulty: 'normal', graphics: 'high' });
  it('makes one readable file, with bugs first', () => {
    const file = notesFile([note('idea', 'More dogs'), note('bug', 'Fell through\nthe floor')], 'Test');
    expect(file.indexOf('## Bug (1)')).toBeLessThan(file.indexOf('## Idea (1)')); expect(file).toContain('1. Fell through\n   the floor'); expect(file).toContain('near the well (1, 0, -2), exploring'); expect(file).not.toContain('Confusing');
  });
  it('still works when the browser keeps nothing', () => { const n = new Notes(); n.add(note('bug', '  x  ')); expect(n.all[0].text).toBe('x'); n.remove(n.all[0]); expect(n.all.length).toBe(0); });
});
