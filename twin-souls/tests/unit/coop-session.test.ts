/** The shared session of the game for two, without a network: coming and going, asking twice, and saving. */
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { HEAPS, HORN, KEEPER } from '../../src/coop/HillShape';
import type { Saved, Tell } from '../../src/coop/Messages';
import type { Who } from '../../src/coop/rules/DuoFight';
import { newRecord, type Rec, type Request } from '../../src/coop/rules/Record';
import { SaveFile } from '../../src/coop/server/SaveFile';
import { Session } from '../../src/coop/server/Session';

const table = (rec: Partial<Rec> = {}, saved = true) => {
  const heard: [Tell[], Tell[]] = [[], []], saves: Saved[] = []; let now = 1000, id = 10;
  const s = new Session({ tell: (w, m) => { heard[w].push(m); }, changed: () => {}, save: (x) => { saves.push(x); }, now: () => now, random: () => 0.3 }, saved ? { at: 5, rec: { ...newRecord(7), talk: null, ...rec } } : null);
  const stand = (w: Who, x: number, z: number) => s.hear(w, { t: 'pose', p: { x, y: 0, z, yaw: 0, speed: 0 } });
  return { s, heard, saves, stand, pass: (ms: number) => { now += ms; s.tick(); }, ask: (w: Who, r: Request, n = ++id) => s.hear(w, { t: 'ask', id: n, r }), last: (w: Who, t: Tell['t']) => heard[w].filter((m) => m.t === t).at(-1),
    begin: () => { for (const w of [0, 1] as Who[]) { s.join(w, false); s.hear(w, { t: 'ready' }); } } };
};
const heap = HEAPS[0];
/** Plays whatever is showing until the two have to choose again, or the fight is over. */
const show = (t: ReturnType<typeof table>) => { for (let i = 0; i < 300; i++) { const a = t.heard[0].at(-1), n = [...t.heard[0]].reverse().find((m) => m.t === 'play'); if (a?.t !== 'play' || n?.t !== 'play') return; for (const w of [0, 1] as Who[]) t.s.hear(w, { t: 'done', n: n.n, grade: 'good' }); } };

describe('the shared session', () => {
  it('waits until both are here and ready', () => {
    const t = table(); t.s.join(0, false); t.s.hear(0, { t: 'ready' }); t.stand(0, heap.x, heap.z); t.ask(0, { t: 'gather', id: heap.id }); expect(t.s.rec.gathered).toEqual([]);
    t.s.join(1, false); t.s.hear(1, { t: 'ready' }); t.ask(0, { t: 'gather', id: heap.id }); expect(t.s.rec.gathered).toEqual([heap.id]);
  });
  it('carries out a request once, however often it arrives, and a heap once, whoever is first', () => {
    const t = table(); t.begin(); t.stand(0, heap.x, heap.z); t.stand(1, heap.x, heap.z); t.ask(0, { t: 'gather', id: heap.id }, 50); t.ask(0, { t: 'gather', id: heap.id }, 50); const { bag } = t.s.rec; t.ask(1, { t: 'gather', id: heap.id }); expect(t.s.rec.bag).toEqual(bag); expect(t.s.rec.gathered).toEqual([heap.id]);
  });
  it('refuses what is out of reach, and positions that are not on the hill', () => {
    const t = table(); t.begin(); t.stand(0, heap.x + 9, heap.z); t.ask(0, { t: 'gather', id: heap.id }); expect(t.s.rec.gathered).toEqual([]); expect(t.last(0, 'tell')).toMatchObject({ text: 'Too far away' });
    t.stand(0, 0, 0); expect(t.s.seats[0].pose!.x).toBe(heap.x + 9); t.s.hear(0, { t: 'pose', p: { x: NaN, y: 0, z: 0, yaw: 0, speed: 0 } }); expect(t.s.seats[0].step).toBe(1);
  });
  it('survives nonsense', () => { const t = table(); t.begin(); for (const m of [null, 5, {}, { t: 'ask' }, { t: 'ask', id: 99, r: { t: 'place', piece: [1] } }, { t: 'ask', id: 100, r: { t: 'place' } }, { t: 'pose' }, { t: 'choice' }, { t: 'done' }, { t: 'offer' }]) expect(() => t.s.hear(0, m as never)).not.toThrow(); });
  it('keeps the place of somebody who drops out, and lets go of what they held', () => {
    const t = table({ phase: 'prepare', fuel: 80 }); t.begin(); t.stand(0, HORN.x, HORN.z); t.ask(0, { t: 'together', what: 'horn' }); expect(t.s.rec.hands).not.toBeNull();
    t.s.leave(0); expect(t.s.rec.hands).toBeNull(); expect(t.s.playing).toBe(false); t.s.join(0, true); expect(t.s.playing).toBe(true); expect(t.s.seats[0].ready).toBe(true);
  });
  it('stands still for both while one has paused', () => {
    const t = table({ phase: 'prepare', fuel: 80 }); t.begin(); t.s.hear(1, { t: 'pause', on: true }); t.pass(1000); for (let i = 0; i < 60; i++) t.pass(1000); expect(t.s.rec.fuel).toBe(80); t.stand(0, heap.x, heap.z); t.ask(0, { t: 'gather', id: heap.id }); expect(t.s.rec.gathered).toEqual([]);
    t.s.hear(1, { t: 'pause', on: false }); for (let i = 0; i < 60; i++) t.pass(1000); expect(t.s.rec.fuel).toBeLessThan(80);
  });
  it('lets only the host begin a new campaign, and not in the middle of a game', () => {
    const t = table({ wave: 2, phase: 'prepare' }); t.s.join(0, false); t.s.hear(0, { t: 'create' }, false); expect(t.s.rec.wave).toBe(2); t.begin(); t.s.hear(0, { t: 'create' }, true); expect(t.s.rec.wave).toBe(2);
    t.s.leave(1); t.s.hear(0, { t: 'create' }, true); expect(t.s.rec.wave).toBe(0); expect(t.saves.at(-1)!.rec.wave).toBe(0);
  });
  it('takes a browser\'s copy only when it has no campaign of its own', () => {
    const mine = { at: 9, rec: { ...newRecord(3), talk: null, wave: 2, phase: 'prepare' as const } }, a = table({}, false); a.s.join(0, false); a.s.hear(0, { t: 'offer', saved: mine }); expect(a.s.rec.wave).toBe(2);
    const b = table({ wave: 1, phase: 'prepare' }); b.s.join(0, false); b.s.hear(0, { t: 'offer', saved: mine }); expect(b.s.rec.wave).toBe(1);
  });
  it('plays a whole fight, with a drop in the middle, and saves once it is won', () => {
    const t = table({ phase: 'prepare', fuel: 100, bag: { timber: 40, stone: 0 }, difficulty: ['story', 'story'] }); t.begin(); t.stand(0, HORN.x, HORN.z); t.stand(1, HORN.x, HORN.z); t.ask(0, { t: 'together', what: 'horn' }); t.ask(1, { t: 'together', what: 'horn' }); expect(t.s.fighting).toBe(true);
    let rounds = 0; while (t.s.fighting && rounds++ < 40) {
      const c = t.last(0, 'choose'); if (c?.t !== 'choose') throw new Error('nothing to choose'); const foe = c.view.foes.findIndex((f) => f.health > 0), low = c.view.fuel < 40;
      if (c.view.health[0] > 0) t.s.hear(0, { t: 'choice', round: c.view.round, c: { action: low && c.view.last[0] !== 'feed' ? 'feed' : c.view.health[1] <= 0 ? 'raise' : 'strike', foe } });
      if (rounds === 2) { t.s.leave(1); t.s.join(1, true); expect(t.heard[1].slice(-2).map((m) => m.t)).toEqual(['fight', 'choose']); }
      if (c.view.health[1] > 0) t.s.hear(1, { t: 'choice', round: c.view.round, c: { action: c.view.health[0] <= 0 ? 'raise' : 'strike', foe } });
      if (rounds === 3) { t.s.leave(1); const n = t.heard[0].length; const p = t.last(0, 'play'); if (p?.t === 'play') t.s.hear(0, { t: 'done', n: p.n }); expect(t.heard[0].length).toBe(n); t.s.join(1, true); expect(t.heard[1].at(-1)).toEqual(p); }
      show(t);
    }
    expect(t.s.fighting).toBe(false); expect(t.last(1, 'fightEnd')).toMatchObject({ outcome: 'won' }); expect(t.s.rec.wave).toBe(1); expect(t.saves.at(-1)!.rec.wave).toBe(1);
  });
  it('does not wait for ever for a screen that never answers', () => {
    const t = table({ phase: 'prepare', fuel: 100 }); t.begin(); for (const w of [0, 1] as Who[]) t.stand(w, HORN.x, HORN.z); t.ask(0, { t: 'together', what: 'horn' }); t.ask(1, { t: 'together', what: 'horn' }); for (const w of [0, 1] as Who[]) t.s.hear(w, { t: 'choice', round: 1, c: { action: 'strike', foe: 0 } });
    const n = t.heard[0].length; t.pass(5000); expect(t.heard[0].length).toBe(n); t.pass(21000); expect(t.heard[0].length).toBeGreaterThan(n);
  });
  it('ignores an answer that belongs to a line that has gone by', () => {
    const t = table({ talk: { at: 'hello', votes: [null, null], differed: 0 } }); t.begin(); t.stand(0, KEEPER.x, KEEPER.z); t.ask(0, { t: 'say', pick: 0, at: 'hello' }); t.ask(1, { t: 'say', pick: 0, at: 'hello' }); expect(t.s.rec.talk!.at).toBe('thief'); t.ask(0, { t: 'say', pick: 0, at: 'hello' }); expect(t.s.rec.talk!.votes).toEqual([null, null]);
  });
});

describe('the save file', () => {
  const folders: string[] = [], folder = () => { const f = mkdtempSync(join(tmpdir(), 'oath-')); folders.push(f); return f; }; afterEach(() => { folders.splice(0).forEach((f) => rmSync(f, { recursive: true, force: true })); });
  const save = (seed: number, wave: number): Saved => ({ at: 100 + wave, rec: { ...newRecord(seed), talk: null, wave, phase: 'prepare' } });
  it('comes back after a restart, and uses the milestone before if it is damaged', () => {
    const at = folder(), a = new SaveFile(at); a.write(save(1, 1), true); a.write(save(1, 2), true); expect(new SaveFile(at).read()!.rec.wave).toBe(2);
    writeFileSync(a.path, '{"at": 3, "rec": {"vers'); expect(new SaveFile(at).read()!.rec.wave).toBe(1);
  });
  it('keeps the old campaign when a new one begins', () => { const at = folder(), a = new SaveFile(at); a.write(save(1, 2), true); new SaveFile(at).write(save(2, 0), true); const kept = readdirSync(at).find((f) => /^\d{4}-/.test(f)); expect(JSON.parse(readFileSync(join(at, kept!), 'utf8')).rec.wave).toBe(2); });
});

describe('the one-player game', () => {
  it('loads nothing of the game for two, and nothing for networks', () => {
    const seen = new Set<string>(), packages = new Set<string>(), read = (file: string): void => {
      if (seen.has(file)) return; seen.add(file); if (!file.endsWith('.ts')) return;
      for (const [, name] of readFileSync(file, 'utf8').matchAll(/(?:from|import)\s*\(?\s*'([^']+)'/g)) { if (!name.startsWith('.')) { packages.add(name); continue; } const base = resolve(dirname(file), name), found = [base, `${base}.ts`, join(base, 'index.ts')].find((f) => /\.\w+$/.test(f) && existsSync(f)); if (found) read(found); }
    };
    read(resolve('src/main.ts')); expect(seen.size).toBeGreaterThan(80); expect([...seen].filter((f) => f.includes('/coop/'))).toEqual([]); expect([...packages].filter((p) => /colyseus|express|^ws$/.test(p))).toEqual([]);
  });
});
