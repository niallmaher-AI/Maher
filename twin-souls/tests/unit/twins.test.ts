import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../../src/data/chapters';
import { newGame } from '../../src/game/GameState';
import { Agreement, dice } from '../../src/coop/twin/Agreement';
import { GATES } from '../../src/coop/twin/Gates';
import type { Ask, Tell, TwinSave, Who } from '../../src/coop/twin/Messages';
import { newSecond, twoHeroes } from '../../src/coop/twin/SecondHero';
import { TwinCombat, type Choice } from '../../src/coop/twin/TwinCombat';
import { BookFile } from '../../src/coop/server/BookFile';
import { PATIENCE, TwinSession, type Book } from '../../src/coop/server/TwinSession';
import { KAELS, make } from '../tools/fights';

/** A session with two pretend browsers. */
function table(book: Book = { current: null, saves: {} }, coin = 0.1) {
  const heard: [Tell[], Tell[]] = [[], []], kept: Book[] = []; let now = 0;
  const session = new TwinSession({ tell: (w, m) => { heard[w].push(structuredClone(m)); }, keep: (b) => { kept.push(structuredClone(b)); }, now: () => now, random: () => coin }, book);
  const pacts = ([0, 1] as Who[]).map((w) => new Agreement(() => w, (m) => session.hear(w, m)));
  /** Hands each browser what has come in since the last time. */
  const at = [0, 0], deliver = () => { for (const w of [0, 1]) for (; at[w] < heard[w].length; at[w]++) { const m = heard[w][at[w]]; if (m.t === 'load') pacts[w].restart(m.epoch); if (m.t === 'act') pacts[w].queue.push(m.a); if (m.t === 'vote') pacts[w].hearVote(m.v); if (m.t === 'done') pacts[w].hearResult(m.r); } };
  const start = () => { for (const w of [0, 1] as Who[]) { session.join(w, false); session.hear(w, { t: 'ready', on: true }); } deliver(); };
  return { session, heard, kept, pacts, deliver, start, pass: (ms: number) => { now += ms; session.tick(); deliver(); }, both: (m: Ask) => { session.hear(0, m); session.hear(1, m); deliver(); }, last: (w: Who, t: Tell['t']) => heard[w].filter((m) => m.t === t).at(-1) };
}
const save = (chapter = 1): TwinSave => ({ ...newGame(), chapter: chapter as 1, savedAt: 5 });

describe('the session of the ten chapters for two', () => {
  it('begins for both at once, when both are ready', () => {
    const t = table(); t.session.join(0, false); t.session.hear(0, { t: 'ready', on: true }); expect(t.last(0, 'load')).toBeUndefined(); t.session.join(1, false); expect(t.last(0, 'load')).toBeUndefined();
    t.session.hear(1, { t: 'ready', on: true }); expect(t.last(0, 'load')).toEqual(t.last(1, 'load')); expect(t.session.room.epoch).toBe(1);
  });
  it('puts the deeds of both into one order', () => {
    const t = table(); t.start(); t.pacts[1].deed('i:chest'); t.pacts[0].deed('i:door'); t.deliver();
    for (const p of t.pacts) expect([p.next(), p.next()].map((a) => [a?.n, a?.who, a?.key])).toEqual([[1, 1, 'i:chest'], [2, 0, 'i:door']]);
  });
  it('carries out one deed, when both press at the same moment', () => {
    const t = table(); t.start(); t.pacts[0].deed('i:chest'); t.pacts[1].deed('i:chest'); t.deliver(); for (const p of t.pacts) { const a = p.next()!; p.finished = a.n; expect(p.next()).toBeNull(); expect(p.finished).toBe(2); }
    t.pacts[1].deed('i:chest'); t.deliver(); expect(t.pacts[0].next()?.n).toBe(3); // Later it may well be done again.
  });
  it('waits for both, and lets a line go on when one of them does not answer', async () => {
    const t = table(); t.start(); const [a, b] = t.pacts.map((p) => p.ask('next', 'say hello')); a.vote('next'); t.deliver(); expect(b.votes[0]).toBe('next'); t.pass(PATIENCE - 1000); expect(t.last(0, 'done')).toBeUndefined(); t.pass(2000); expect((await b.done).values).toEqual(['next', 'next']); await a.done;
  });
  it('does not hurry anybody while the game is paused', () => { const t = table(); t.start(); t.pacts[0].ask('next', 'say hello').vote('next'); t.session.hear(1, { t: 'pause', on: true }); t.pass(PATIENCE * 3); expect(t.last(0, 'done')).toBeUndefined(); });
  it('lets both change their minds, and throws a coin after the third quarrel', async () => {
    const t = table(); t.start(); const [a, b] = t.pacts.map((p) => p.ask('same', 'say choose')); a.vote(0); b.vote(1); expect(t.last(0, 'done')).toBeUndefined(); a.vote(1); t.deliver(); expect((await a.done).values).toEqual([1, 1]); expect((await b.done).coin).toBeUndefined();
    const [c, d] = t.pacts.map((p) => p.ask('same', 'say again')); c.vote(0); d.vote(1); c.vote(2); expect(t.heard[0].filter((m) => m.t === 'done')).toHaveLength(1); d.vote(3); t.deliver(); const r = await c.done; expect(r.coin).toBe(true); expect(r.values).toEqual([2, 2]); expect((await d.done).values).toEqual([2, 2]);
  });
  it('gives both the same dice', async () => { const t = table(); t.start(); const r = t.pacts.map((p) => p.meet('both', 'fight', 0)); t.deliver(); const [x, y] = (await Promise.all(r)).map((v) => dice(v.seed!)); expect([x(), x(), x()]).toEqual([y(), y(), y()]); });
  it('goes back to the last saved game, when the two stories come apart', () => {
    const t = table(); t.start(); t.session.hear(0, { t: 'save', epoch: 1, data: save() }); t.pacts[0].ask('next', 'say one').vote('next'); t.pacts[1].ask('next', 'say two').vote('next'); t.deliver();
    const m = t.last(1, 'load'); expect(m).toMatchObject({ epoch: 2, data: { savedAt: 5 } }); expect(t.pacts[0].epoch).toBe(2);
  });
  it('goes back to the last saved game only if both want it', () => { const t = table(); t.start(); t.session.hear(0, { t: 'save', epoch: 1, data: save() }); t.session.hear(0, { t: 'back', on: true }); expect(t.session.room.epoch).toBe(1); t.session.hear(1, { t: 'back', on: true }); expect(t.session.room.epoch).toBe(2); });
  it('loads the last saved game for both, when one of them has been away', () => {
    const t = table(); t.start(); t.session.hear(0, { t: 'save', epoch: 1, data: save() }); t.session.leave(1); t.session.hear(0, { t: 'save', epoch: 1, data: { ...save(), savedAt: 9 } }); t.session.join(1, true); expect(t.last(0, 'load')).toMatchObject({ epoch: 2, data: { savedAt: 9 } });
  });
  it('takes saved games only from Kael\'s side, as long as he is there', () => { const t = table(); t.start(); t.session.hear(1, { t: 'save', epoch: 1, data: save() }); expect(t.kept).toHaveLength(0); t.session.leave(0); t.session.hear(1, { t: 'save', epoch: 1, data: save() }); expect(t.kept).toHaveLength(1); });
  it('ignores whatever belongs to a game that has been left, and every nonsense', () => { const t = table(); t.start(); t.session.hear(0, { t: 'deed', epoch: 0, d: { key: 'i:chest', after: 0 } }); t.session.hear(0, { t: 'save', epoch: 1, data: { chapter: 99 } as never }); expect(t.last(1, 'act')).toBeUndefined(); expect(t.kept).toHaveLength(0); });
  it('keeps the hero who plays, but not while they are playing', () => { const t = table(); t.start(); expect(t.session.exchange()).toBe(false); t.session.leave(1); expect(t.session.exchange()).toBe(true); });
});

describe('the shared saved games on the disk', () => {
  it('survive a restart, with what the second hero has of her own, and a damaged file', () => {
    const folder = mkdtempSync(join(tmpdir(), 'book-')), file = new BookFile(folder), second = { health: 40, energy: 7, x: 1, y: 2, z: 3, yaw: 0 };
    file.write({ current: 1, saves: { 1: { ...save(), second } } }); file.flush(); expect(new BookFile(folder).read()).toMatchObject({ current: 1, saves: { 1: { second } } });
    file.write({ current: 1, saves: { 1: { ...save(), second, gold: 99 } } }); file.flush(); writeFileSync(file.path, '{"cur'); expect(new BookFile(folder).read()).toMatchObject({ current: 1, saves: { 1: { second } } }); rmSync(folder, { recursive: true });
  });
});

describe('a fight for two', () => {
  const fight = (foes: ConstructorParameters<typeof TwinCombat>[0], random: () => number = () => 0.5) => { const k = make(KAELS.trials); newSecond(k.state, k.inventory); const [a, b] = twoHeroes(k.state, k.inventory, k.souls, k); return new TwinCombat(foes, [{ name: 'Kael', sword: 'solara', player: a }, { name: 'Umbra', sword: 'umbra', player: b }], {}, random, undefined, () => 'normal'); };
  const defend: Choice = { action: 'defend', target: 0 };
  it('gives each only the powers of their own sword', () => { const c = fight(['guardian']), ids = (w: Who) => c.choices(w).map((a) => a.id); expect(ids(0)).toContain('solara_heal'); expect(ids(0)).not.toContain('umbra_strike'); expect(ids(1)).toContain('umbra_strike'); expect(ids(1)).not.toContain('solara_heal'); });
  it('is lost only when both have fallen, and either can help the other up', () => {
    const c = fight(['guardian']); const [kael, umbra] = c.heroes.map((h) => h.player.stats); umbra.damage(umbra.health - 1); for (let n = 0; n < 30 && !c.down[1]; n++) { kael.heal(200); if (umbra.health > 1) umbra.damage(umbra.health - 1); c.actBoth([defend, { action: 'attack', target: 0 }]); }
    expect(c.down[1]).toBe(true); expect(c.outcome).toBe('ongoing'); expect(c.choices(1)).toEqual([]); const help = c.choices(0).find((a) => a.id === 'help'); expect(help?.blocked).toBeFalsy(); c.actBoth([{ action: 'help', target: 0 }, null]); expect(c.outcome).toBe('ongoing');
  });
  it('goes the same way on both sides, with the same dice', () => { const play = () => { const c = fight(['guardian'], dice(42)); const log: unknown[] = []; for (let n = 0; n < 8 && c.outcome === 'ongoing'; n++) log.push(c.actBoth([c.down[0] ? null : defend, c.down[1] ? null : { action: 'attack', target: 0 }], 'good', (n % 2) as Who)); return JSON.stringify(log); }; expect(play()).toBe(play()); });
});

describe('the puzzles for two', () => {
  it('belong to things that exist', () => { for (const g of GATES) if (String(g.keys).startsWith('/^i:')) expect(CHAPTERS[g.chapter].interactions.some((i) => g.keys.test(`i:${i.id}`)), String(g.keys)).toBe(true); });
  it('never ask for the hero who has to stand somewhere else', () => { for (const g of GATES) if (g.hold) expect(g.near, String(g.keys)).toBeUndefined(); });
});
