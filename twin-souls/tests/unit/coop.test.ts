import '../../src/coop/BuildHere';
import { describe, expect, it } from 'vitest';
import type { SavedPiece } from '../../src/building/BuildPlan';
import { buildAreaAt } from '../../src/data/buildAreas';
import type { Grade } from '../../src/data/balance';
import { BEAM, GAPS, GORGE, HEAPS, hillHeight, KEEPER, RAISED, RUNES, HX, keepOnHill, STAND, START, STONES, WALL_Z } from '../../src/coop/HillShape';
import { actionsFor, COST, DUO, DuoFight, type ActionId, type Answers, type Choice, type FightEvent, type FightStart, type Who } from '../../src/coop/rules/DuoFight';
import { assault, breaks, FIRE, readGaps, WAVES } from '../../src/coop/rules/Night';
import { again, answer, heapThere, newRecord, readRecord, survived, takeSide, type Rec, type Request } from '../../src/coop/rules/Record';
import { hint, needed, solved, startSigns } from '../../src/coop/rules/Signs';
import { beginTalk, TALK, vote } from '../../src/coop/rules/Talk';
import { randomFrom } from '../../src/world/Noise';

const close = (gap: number, kind: SavedPiece[0] = 'barricade'): SavedPiece[] => [-2, 0, 2].map((d) => [kind, GAPS[gap].x + d, WALL_Z, 0, 0]);
const run = (rec: Rec, ...asks: [Who, Request][]): Rec => asks.reduce((r, [who, q]) => answer(r, who, q).rec, rec);
const start = (o: Partial<FightStart> = {}): FightStart => ({ wave: 1, foes: ['walker', 'sword'], foeHealth: 1, sides: ['flame', 'shade'], difficulty: ['normal', 'normal'], energy: [40, 40], fuel: 60, timber: 10, ...o });
/** Plays one round and returns what happened. */
function round(f: DuoFight, a: Choice, b: Choice, grade: Grade = 'good'): FightEvent[] {
  const list: FightEvent[] = [], turn = f.play([a, b]);
  for (let s = turn.next(); !s.done;) { list.push(s.value); const e = s.value; s = turn.next([grade, grade].map((g, i) => (e.t === 'twin' || e.t === 'blow' || e.t === 'strike' && e.who === i ? g : undefined)) as Answers); }
  return list;
}
const strike = (foe: number): Choice => ({ action: 'strike', foe });

describe('the four stones', () => {
  it('always start wrong, and can always be solved', () => { for (let seed = 1; seed < 300; seed++) { const now = startSigns(seed); expect(solved(seed, now)).toBe(false); needed(seed).forEach((n, i) => expect(n).not.toBe(now[i])); expect(solved(seed, needed(seed))).toBe(true); } });
  it('need both sides', () => {
    let r = newRecord(5); const alone = answer(r, 1, { t: 'turn', stone: 0 }); expect(alone.ok).toBe(false); expect(alone.tell).toContain('Merrin');
    needed(5).forEach((n, i) => { const who: Who = STONES[i].side === 'flame' ? 0 : 1; while (r.signs[i] !== n) r = run(r, [who, { t: 'turn', stone: i }]); }); expect(r.phase).toBe('open');
    expect(answer(r, 0, { t: 'turn', stone: 0 }).ok).toBe(false);
  });
  it('gives hints that end with a plain answer', () => { const now = startSigns(9), i = 0; expect(hint(0, 9, now)).not.toContain('Turn'); expect(hint(2, 9, now)).toContain(STONES[i].name); expect(hint(5, 9, needed(9))).toContain('together'); });
});

describe('work for two', () => {
  it('needs both of them to take hold', () => {
    let r = run(newRecord(1), [0, { t: 'together', what: 'beam' }]); expect(r.bag.timber).toBe(0); r = run(r, [0, { t: 'together', what: 'beam' }]); expect(r.bag.timber).toBe(0);
    const a = answer(r, 1, { t: 'together', what: 'beam' }); expect(a.done).toBe('beam'); expect(a.rec.bag.timber).toBe(BEAM.timber); expect(answer(a.rec, 0, { t: 'together', what: 'beam' }).ok).toBe(false);
  });
  it('shares one bag, and nothing is picked up twice', () => { const r = run(newRecord(1), [0, { t: 'gather', id: 't_road' }], [1, { t: 'gather', id: 's_road' }]); expect(r.bag).toEqual({ timber: 5, stone: 5 }); expect(heapThere(r, 't_road')).toBe(false); expect(heapThere(r, 't_wave1a')).toBe(false); });
  it('takes the price from the bag and gives it back', () => {
    const p: SavedPiece = ['bridge', HX + 1, -31, 0, 0, 0]; let r = run(newRecord(1), [0, { t: 'gather', id: 't_road' }], [1, { t: 'place', piece: p }]); expect(r.bag.timber).toBe(2); expect(answer(r, 0, { t: 'place', piece: ['bridge', HX + 1, -29, 0, 0, 0] }).ok).toBe(false);
    r = run(r, [0, { t: 'remove', piece: p }]); expect(r.bag.timber).toBe(5); expect(r.built).toEqual([]); expect(answer(run(newRecord(1), [0, { t: 'gather', id: 't_road' }]), 0, { t: 'place', piece: p }, () => 'Something is in the way')).toMatchObject({ ok: false, tell: 'Something is in the way' });
  });
  it('ignores nonsense from the other computer', () => { const r = newRecord(1); for (const q of [{ t: 'place', piece: ['castle', 0, 0, 0, 0] }, { t: 'place', piece: null }, { t: 'turn', stone: 99 }, { t: 'gather', id: '__proto__' }, { t: 'together', what: 'x' }, { t: 'zzz' }]) expect(answer(r, 1, q as unknown as Request)?.rec ?? r).toEqual(r); });
  it('gives a hero to each, with their energy', () => { const from = { ...newRecord(1), energy: [10, 90] as [number, number] }; expect(takeSide(from, 0, 'flame')).toBe(from); const r = takeSide(from, 1, 'flame'); expect(r.sides).toEqual(['shade', 'flame']); expect(r.energy).toEqual([90, 10]); });
  it('reads back what it stored, and begins an interrupted wave again', () => { const r = run(newRecord(3), [0, { t: 'gather', id: 't_road' }]); expect(readRecord(JSON.parse(JSON.stringify(r)))).toEqual(r); expect(readRecord({ ...r, phase: 'fight', fuel: 33 })).toMatchObject({ phase: 'prepare', fuel: 33 }); for (const bad of [null, 3, {}, { version: 1 }, { ...r, sides: ['flame', 'flame'] }]) expect(readRecord(bad)).toBeNull(); });
});

describe('a conversation for two', () => {
  it('moves on only when both have read the line', () => { const t = beginTalk('hello'), a = vote(t, 0, 0); expect(a.state?.at).toBe('hello'); expect(vote(a.state!, 0, 0).state?.at).toBe('hello'); expect(vote(a.state!, 1, 0).state?.at).toBe('thief'); });
  it('decides only when both agree, and minds can be changed', () => {
    let r: Rec = { ...newRecord(1), talk: beginTalk('wounded') }; r = run(r, [0, { t: 'say', pick: 0 }], [0, { t: 'say', pick: 1 }]); expect(r.talk!.votes).toEqual([1, null]); r = run(r, [1, { t: 'say', pick: 0 }]); expect(r.decided.wounded).toBeUndefined(); expect(r.talk).toMatchObject({ votes: [null, null], differed: 1 });
    r = run(r, [0, { t: 'say', pick: 1 }], [1, { t: 'say', pick: 1 }]); expect(r.decided.wounded).toBe('road'); expect(r.talk!.at).toBe('road'); r = run(r, [0, { t: 'say', pick: 0 }], [1, { t: 'say', pick: 0 }]); expect(r.talk).toBeNull();
  });
  it('never lets a disagreement hold up the game, and lets the loser have the last word next time', () => {
    const differ = (rec: Rec, coin: number) => { let r = rec; for (let i = 0; i < 3; i++) for (const w of [0, 1] as Who[]) r = answer(r, w, { t: 'say', pick: w }, undefined, () => coin).rec; return r; };
    const one = differ({ ...newRecord(1), talk: beginTalk('caught') }, 0.1); expect(one.decided.timber).toBe('truth'); expect(one.word).toBe(1);
    const two = differ({ ...one, talk: beginTalk('wounded') }, 0.1); expect(two.decided.wounded).toBe('road'); expect(two.word).toBeNull();
  });
  it('remembers what brought the heroes closer', () => { const r = run({ ...newRecord(1), talk: beginTalk('caught') }, [0, { t: 'say', pick: 1 }], [1, { t: 'say', pick: 1 }]); expect(r.trust).toBe(1); expect(r.decided.timber).toBe('cover'); });
  it('has no dead ends', () => { for (const n of Object.values(TALK)) for (const to of n.choices ? n.choices.map((c) => c.to) : [n.to]) expect(to === null || to! in TALK).toBe(true); expect(vote(beginTalk('wounded'), 0, 9).ok).toBe(false); });
  it('makes both answers worth something', () => { expect(assault([], 3, true).health).toBeLessThan(assault([], 3).health); expect(assault([], 1, true).health).toBe(1); const f = new DuoFight(start({ minded: true, foes: ['walker'] }), () => 0.9), g = new DuoFight(start({ foes: ['walker'] }), () => 0.9); for (const x of [f, g]) round(x, { action: 'guard', foe: 0 }, { action: 'guard', foe: 0 }); expect(f.fuel).toBeGreaterThan(g.fuel); });
});

describe('the hill', () => {
  it('has a gorge that is three bridges wide, with level banks', () => { expect(GORGE.north - GORGE.south).toBe(6); for (const z of [GORGE.south, GORGE.north]) expect(hillHeight(HX + 1, z)).toBeCloseTo(0); expect(hillHeight(HX + 1, -29)).toBeLessThan(-10); });
  it('can be built on, but not where they fight', () => { expect(buildAreaAt(HX + 1, WALL_Z, 0)?.id).toBe('beacon_hill'); expect(buildAreaAt(HX + 1, -29, -10)).toBeUndefined(); for (const g of GAPS) { expect(Math.abs(g.x % 2)).toBe(1); for (const [x, z, r] of buildAreaAt(HX, 0, 0)!.reserved) expect(Math.hypot(Math.max(Math.abs(x - g.x) - 3, 0), z - WALL_Z)).toBeGreaterThan(r); } });
  it('puts everything where it can be reached', () => { for (const p of [...HEAPS, ...STONES, ...START, BEAM, ...STAND.players, ...RUNES, KEEPER]) { expect(keepOnHill(p.x, p.z)).toBeNull(); expect(hillHeight(p.x, p.z)).toBeCloseTo(0); } expect(new Set(HEAPS.map((h) => h.id)).size).toBe(HEAPS.length); });
  it('cannot be crossed by one player: the runes need both, and the timber on the first bank is too little without them', () => {
    const timber = HEAPS.filter((h) => h.z < GORGE.south && h.material === 'timber').length * 5; expect(timber).toBeGreaterThanOrEqual(3); expect(timber).toBeLessThan(9);
    const a = run(newRecord(1), [0, { t: 'together', what: 'bridge' }]), b = answer(a, 1, { t: 'together', what: 'bridge' }); expect(a.built).toEqual([]); expect(b.rec.built).toEqual(RAISED); expect(RAISED.some((p) => p[2] === -29)).toBe(false);
  });
});

describe('the walls', () => {
  it('close a gap only when all three squares are filled, across it', () => { expect(readGaps(close(0)).map((g) => g.closed)).toEqual([true, false, false]); expect(readGaps(close(1).slice(1))[1]).toMatchObject({ closed: false, filled: 2 }); expect(readGaps(close(2).map(([k, x, z, l]) => [k, x, z, l, 1]))[2].closed).toBe(false); });
  it('let two through, and one more for each open gap', () => { expect(assault([], 1).foes).toHaveLength(4); expect(assault([...close(0), ...close(1)], 1).foes).toHaveLength(3); const all = assault([...close(0), ...close(1), ...close(2)], 3); expect(all.foes).toHaveLength(2); expect(all.foes[0]).toBe('captain'); expect(all.health).toBeLessThan(1); expect(assault(close(0, 'stone_wall'), 1).health).toBe(1); });
  it('lose timber to every wave, but never stone', () => { const built = [...close(0), ...close(1, 'stone_wall')]; expect(breaks(built, 1)).toHaveLength(1); expect(breaks(built, 2)).toHaveLength(2); expect(breaks(built, 2).every(([k]) => k === 'barricade')).toBe(true); });
  it('survive a lost fight, and end the night after the last wave', () => {
    const r = { ...newRecord(1), phase: 'fight' as const, built: close(0), fuel: 20 }; expect(again(r, true)).toMatchObject({ phase: 'prepare', fuel: FIRE.again, built: close(0), falls: 1 });
    const left = { energy: [50, 60] as [number, number], fuel: 44, timber: 7 }, one = survived(r, left); expect(one.rec).toMatchObject({ phase: 'prepare', wave: 1, fuel: 44 }); expect(one.rec.built).toHaveLength(2); expect(survived({ ...r, wave: WAVES - 1 }, left).rec.phase).toBe('dawn');
  });
});

describe('a fight for two', () => {
  it('breaks a heavy attack when both strike the same foe', () => { const f = new DuoFight(start({ foes: ['captain'] }), () => 0.5); while (!f.foes[0].heavy) round(f, { action: 'mend', foe: 0 }, { action: 'step', foe: 0 }, 'perfect'); const e = round(f, strike(0), strike(0)); expect(e.some((x) => x.t === 'broken')).toBe(true); expect(e.some((x) => x.t === 'blow')).toBe(false); });
  it('does not break it when only one strikes', () => { const f = new DuoFight(start({ foes: ['captain'] }), () => 0.5); while (!f.foes[0].heavy) round(f, { action: 'mend', foe: 0 }, { action: 'step', foe: 0 }, 'perfect'); expect(round(f, strike(0), { action: 'guard', foe: 0 }).some((x) => x.t === 'blow')).toBe(true); });
  it('turns a lonely Eclipse into a strike that costs nothing', () => { const f = new DuoFight(start({ energy: [50, 50] }), () => 0.5), e = round(f, { action: 'twin', foe: 0 }, strike(1)); expect(e.some((x) => x.t === 'twin')).toBe(false); expect(f.energy[0]).toBeGreaterThanOrEqual(50); const g = new DuoFight(start({ energy: [50, 50] }), () => 0.5), both = round(g, { action: 'twin', foe: 0 }, { action: 'twin', foe: 0 }); expect(both.filter((x) => x.t === 'foeHurt')).toHaveLength(2); expect(g.fuel).toBeLessThan(60 - DUO.twinFire); expect(actionsFor(0, { ...g.view, energy: [99, 99] }).find((a) => a.id === 'twin')!.blocked).toBeDefined(); });
  it('lets the one who guards take what was meant for the fire', () => { const f = new DuoFight(start({ foes: ['walker'] }), () => 0.1); expect(f.foes[0].at).toBe('fire'); const e = round(f, { action: 'guard', foe: 0 }, { action: 'mend', foe: 0 }); expect(e.find((x) => x.t === 'blow')).toMatchObject({ at: 0 }); });
  it('can help a friend up, and ends when both are down', () => { const f = new DuoFight(start(), () => 0.5); f.health = [0, 60]; round(f, strike(0), { action: 'raise', foe: 0 }); expect(f.health[0]).toBeGreaterThan(0); f.health = [0, 1]; f.fuel = 100; for (let i = 0; i < 20 && f.outcome === 'ongoing'; i++) round(f, strike(0), { action: 'feed', foe: 0 }, 'ordinary'); expect(f.outcome).toBe('lost'); });
  it('leaves embers when the fire goes out, and one round to save it', () => {
    const f = new DuoFight(start({ fuel: FIRE.perRound, timber: 0 }), () => 0.9), g: Choice = { action: 'guard', foe: 0 }, e = round(f, g, g); expect(e.some((x) => x.t === 'embers')).toBe(true); expect(f.outcome).toBe('ongoing'); expect(f.view.embers).toBe(true);
    const saved = new DuoFight(start({ fuel: FIRE.perRound, timber: 0 }), () => 0.9); round(saved, g, g); round(saved, { action: 'feed', foe: 0 }, g); expect(saved.fuel).toBeGreaterThan(0); saved.fuel = 1; for (let i = 0; i < 2; i++) if (saved.outcome === 'ongoing') round(saved, strike(0), strike(0)); expect(saved.outcome).toBe('lost');
    round(f, strike(0), strike(0)); expect(f.outcome).toBe('lost');
  });
  it('makes them change places', () => { const f = new DuoFight(start({ foes: ['captain'] }), () => 0.9), blocked = (w: Who, id: ActionId) => actionsFor(w, f.view).find((a) => a.id === id)!.blocked; round(f, { action: 'guard', foe: 0 }, { action: 'feed', foe: 0 }); expect(blocked(0, 'guard')).toContain('Rook'); expect(blocked(1, 'feed')).toContain('Merrin'); expect(blocked(1, 'guard')).toBeUndefined(); round(f, { action: 'feed', foe: 0 }, strike(0)); expect(blocked(0, 'guard')).toBeUndefined(); });
  it('lets the friend cover a blow, and both shield the fire', () => {
    const hurt = (cover: Grade) => { const f = new DuoFight(start({ foes: ['captain'] }), () => 0.5); f.foes[0].at = 0; const turn = f.play([strike(0), { action: 'feed', foe: 0 }]); let n = 0; for (let s = turn.next(); !s.done;) { if (s.value.t === 'hurt') n = s.value.amount; s = turn.next(['ordinary', s.value.t === 'blow' ? cover : 'ordinary']); } return n; }; expect(hurt('perfect')).toBeLessThan(hurt('ordinary'));
    const lost = (g: Grade) => { const f = new DuoFight(start({ foes: ['captain'], fuel: 100 }), () => 0.1); round(f, strike(0), strike(0), g); return 100 - f.fuel; }; expect(lost('good')).toBeLessThan(lost('ordinary'));
  });
  it('lets one use the opening that the other has made', () => {
    const make = (parry: Grade) => { const f = new DuoFight(start({ foes: ['captain'] }), () => 0.5); f.foes[0].at = 0; round(f, { action: 'guard', foe: 0 }, { action: 'guard', foe: 0 }, parry); return f; };
    const f = make('perfect'); expect(f.view.foes[0].open).toBe(1); const hit = (x: DuoFight, a: Choice, b: Choice, g: Grade = 'ordinary') => round(x, a, b, g).filter((e) => e.t === 'foeHurt').map((e) => (e as { amount: number }).amount), guard: Choice = { action: 'mend', foe: 0 };
    expect(hit(f, guard, strike(0))[0]).toBeGreaterThan(hit(make('ordinary'), guard, strike(0))[0]); expect(make('ordinary').view.foes[0].open).toBeNull();
    const [one, two] = hit(make('ordinary'), strike(0), strike(0), 'good'); expect(two).toBeGreaterThan(one);
  });
  it('mends choices that cannot be made', () => { const f = new DuoFight(start({ energy: [0, 0], timber: 0 }), () => 0.5); expect(round(f, { action: 'mend', foe: 7 }, { action: 'nonsense' as ActionId, foe: -3 }).filter((x) => x.t === 'strike')).toHaveLength(2); });
});

/** Two players with ordinary sense, to see whether the night can be won and is not a walk. */
function night(random: () => number, press: () => Grade, closed: number, difficulty: 'story' | 'normal' | 'hard' = 'normal'): { won: number; rounds: number[] } {
  let energy: [number, number] = [DUO.startEnergy, DUO.startEnergy], fuel = FIRE.lit, timber = 14; const rounds: number[] = [], built = [0, 1, 2].slice(0, closed).flatMap((g) => close(g));
  for (let wave = 1; wave <= WAVES; wave++) {
    const a = assault(built, wave), f = new DuoFight(start({ wave, foes: a.foes, foeHealth: a.health, energy, fuel, timber, difficulty: [difficulty, difficulty] }), random);
    while (f.outcome === 'ongoing' && f.round < 40) {
      const v = f.view, alive = v.foes.map((x, i) => ({ ...x, i })).filter((x) => x.health > 0), heavy = alive.find((x) => x.intent.heavy && x.intent.at !== 'fire') ?? alive.find((x) => x.intent.heavy), atFire = alive.filter((x) => x.intent.at === 'fire').length;
      const pick = (w: Who): Choice => {
        const can = (id: ActionId) => actionsFor(w, v).some((x) => x.id === id && !x.blocked), sun = v.sides[w] === 'flame', friend = v.health[w ? 0 : 1], aim = (heavy ?? alive.find((x) => x.weakness === (sun ? 'light' : 'shadow')) ?? alive[0]).i;
        if (friend <= 0) return { action: 'raise', foe: 0 };
        if (sun && can('mend') && Math.min(...v.health) < 50) return { action: 'mend', foe: 0 };
        if (v.fuel < 35 && can('feed') && (w === 1 || !actionsFor(1, v).some((x) => x.id === 'feed' && !x.blocked))) return { action: 'feed', foe: 0 };
        if (v.embers && (w === 1 || !can('feed'))) return { action: 'feed', foe: 0 };
        if (atFire > 1 && w === 1 && v.fuel < 50 && can('guard')) return { action: 'guard', foe: 0 };
        if (alive.length > 1 && !v.eclipsed && v.fuel > 40 && v.energy[0] >= COST.twin && v.energy[1] >= COST.twin && Math.min(...v.health) >= 50) return { action: 'twin', foe: aim };
        if (!sun && v.energy[w] >= COST.shade + 10) return { action: 'shade', foe: aim };
        return { action: 'strike', foe: aim };
      };
      const turn = f.play([pick(0), pick(1)]); for (let s = turn.next(); !s.done;) s = turn.next([press(), press()]);
    }
    rounds.push(f.round); if (f.outcome !== 'won') return { won: wave - 1, rounds }; energy = f.energy; fuel = Math.max(f.fuel, FIRE.embers) + 18; timber = f.timber + 8;
  }
  return { won: WAVES, rounds };
}
const presses = (random: () => number, perfect: number, good: number) => (): Grade => { const r = random(); return r < perfect ? 'perfect' : r < perfect + good ? 'good' : 'ordinary'; };
const odds = (closed: number, perfect: number, good: number, d: 'story' | 'normal' | 'hard' = 'normal', n = 400) => { const w = [0, 0, 0, 0]; let rounds = [0, 0, 0]; for (let i = 0; i < n; i++) { const r = randomFrom(i + 1), o = night(r, presses(r, perfect, good), closed, d); w[o.won]++; rounds = rounds.map((x, k) => x + (o.rounds[k] ?? 0) / n); } return { wave1: 1 - w[0] / n, wave2: 1 - (w[0] + w[1]) / n, night: w[3] / n, rounds: rounds.map((x) => +x.toFixed(1)) }; };
describe('the balance of the night', () => {
  it('rewards those who build, without closing the door on those who do not', () => {
    if (process.env.ODDS) for (const d of ['story', 'normal', 'hard'] as const) for (const c of [0, 2, 3]) console.log(d, 'gaps closed', c, 'ordinary', JSON.stringify(odds(c, 0.1, 0.4, d)), 'good', JSON.stringify(odds(c, 0.4, 0.45, d)));
    const none = odds(0, 0.1, 0.4), two = odds(2, 0.1, 0.4), all = odds(3, 0.1, 0.4); expect(none.wave1).toBeGreaterThan(0.6); expect(none.night).toBeLessThan(0.3);
    expect(two.night).toBeGreaterThan(none.night); expect(two.night).toBeGreaterThan(0.3); expect(all.night).toBeGreaterThan(0.75); expect(all.rounds[2]).toBeGreaterThan(4);
    expect(odds(2, 0.1, 0.4, 'story').night).toBeGreaterThan(0.85);
  });
});
