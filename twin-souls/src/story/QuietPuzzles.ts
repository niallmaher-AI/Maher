/**
 * The rules of the two puzzles in the quiet country: the boat, and the front rank. Nothing here knows about 3D, so the tests can
 * try every state. Each has a start, a check for the answer, and a next step for the hints.
 */

// --- The boat ------------------------------------------------------------------------

/** Who is waiting to go over. The boat takes Kael and one of them. */
export type Passenger = 'dog' | 'ewe' | 'barley';
export const PASSENGERS: Passenger[] = ['dog', 'ewe', 'barley'];
export type Bank = 'south' | 'north';
/** Which bank each of the three is on, and Kael. */
export interface Crossing { dog: Bank; ewe: Bank; barley: Bank; kael: Bank }
export const CROSSING_START: Crossing = { dog: 'south', ewe: 'south', barley: 'south', kael: 'south' };
export const across = (b: Bank): Bank => (b === 'south' ? 'north' : 'south');
/** What would go wrong on a bank that Kael has left. The dog cannot help herding the ewe, and the ewe cannot help the barley. */
export function trouble(c: Crossing): 'dog' | 'ewe' | null { return c.ewe === c.kael ? null : c.dog === c.ewe ? 'dog' : c.barley === c.ewe ? 'ewe' : null; }
export const crossed = (c: Crossing): boolean => PASSENGERS.every((p) => c[p] === 'north') && c.kael === 'north';
/** Rows over with one of them, or alone. The boat only takes somebody who is standing on the same bank. */
export const row = (c: Crossing, who: Passenger | null): Crossing | null => (who && c[who] !== c.kael ? null : { ...c, ...(who ? { [who]: across(c.kael) } : {}), kael: across(c.kael) });
export const saveCrossing = (c: Crossing): string => [...PASSENGERS, 'kael' as const].map((k) => c[k][0]).join('');
export function readCrossing(saved: unknown): Crossing {
  const s = String(saved ?? ''), side = (i: number): Bank => (s[i] === 'n' ? 'north' : 'south'); if (!/^[ns]{4}$/.test(s)) return { ...CROSSING_START };
  const c = { dog: side(0), ewe: side(1), barley: side(2), kael: side(3) }; return trouble(c) ? { ...CROSSING_START } : c;
}
/** The shortest way to the end from here, as the passenger for each trip. `null` is a trip alone. */
export function wayAcross(from: Crossing): (Passenger | null)[] {
  const seen = new Set([saveCrossing(from)]), queue: { at: Crossing; way: (Passenger | null)[] }[] = [{ at: from, way: [] }];
  while (queue.length) {
    const { at, way } = queue.shift()!; if (crossed(at)) return way;
    for (const who of [...PASSENGERS, null]) { const next = row(at, who); if (!next || trouble(next) || seen.has(saveCrossing(next))) continue; seen.add(saveCrossing(next)); queue.push({ at: next, way: [...way, who] }); }
  }
  return [];
}

// --- The front rank ------------------------------------------------------------------------

/** The five who are standing there. Kael can ask any of them to change places with whoever is on the right. */
export type Soldier = 'ansel' | 'dunn' | 'ferris' | 'hobb' | 'nell';
export const SOLDIERS: Soldier[] = ['ansel', 'dunn', 'ferris', 'hobb', 'nell'];
/** What the Sergeant's book says about each of them. From the left, as Kael sees them. */
export const RANK_RULES: { text: string; ok: (r: Soldier[]) => boolean }[] = [
  { text: 'Ansel stands at one end of the rank. He needs the room for his drum.', ok: (r) => r[0] === 'ansel' || r[4] === 'ansel' },
  { text: 'Ferris is deaf, and so it is Ferris who stands next to Ansel.', ok: (r) => Math.abs(r.indexOf('ferris') - r.indexOf('ansel')) === 1 },
  { text: 'Dunn stands on the left of Ferris, touching, or neither of them will settle.', ok: (r) => r.indexOf('ferris') - r.indexOf('dunn') === 1 },
  { text: 'Hobb is never put at an end. He wanders off.', ok: (r) => r[0] !== 'hobb' && r[4] !== 'hobb' },
];
export const RANK_START: Soldier[] = ['ansel', 'hobb', 'ferris', 'nell', 'dunn'];
export const rankRight = (r: Soldier[]): boolean => RANK_RULES.every((x) => x.ok(r));
export const everyRank = (left: Soldier[] = SOLDIERS): Soldier[][] => (left.length ? left.flatMap((s) => everyRank(left.filter((x) => x !== s)).map((r) => [s, ...r])) : [[]]);
export const RANK_ANSWER: Soldier[] = everyRank().find(rankRight)!;
/** The one at `i` changes places with the next to the right. The last one has nobody there. */
export function swap(r: Soldier[], i: number): Soldier[] { const n = [...r]; if (i >= 0 && i < n.length - 1) [n[i], n[i + 1]] = [n[i + 1], n[i]]; return n; }
/** Which of them to ask next. Each such step puts one pair the right way round, so following them always gets there. */
export const nextSwap = (r: Soldier[]): number => r.findIndex((s, i) => i < r.length - 1 && RANK_ANSWER.indexOf(s) > RANK_ANSWER.indexOf(r[i + 1]));
export const readRank = (saved: unknown): Soldier[] => { const r = String(saved ?? '').split(',') as Soldier[]; return r.length === 5 && SOLDIERS.every((s) => r.includes(s)) ? r : [...RANK_START]; };
