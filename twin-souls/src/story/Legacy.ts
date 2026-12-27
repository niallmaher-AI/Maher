/** Reads data/legacy.ts for one saved game: which hopes have been met, and which sword Kael leans towards. */
import { HOPES, LEANINGS, type Hope, type Sword } from '../data/legacy';
import type { SaveData } from '../game/GameState';
import type { Condition } from './Script';

const holds = (d: SaveData, c: Condition): boolean => ('flag' in c ? (c.is === undefined ? !!d.flags[c.flag] : d.flags[c.flag] === c.is) : 'notFlag' in c ? !d.flags[c.notFlag] : false);
/** Every hope of the chapters so far, and whether it was met. */
export const hopes = (d: SaveData): (Hope & { met: boolean })[] => HOPES.filter((h) => h.chapter <= d.chapter).map((h) => ({ ...h, met: [h.if, h.or].some((list) => list?.every((c) => holds(d, c))) }));
/** Points for each sword. A tie means that he has been fair to both. */
export function leaning(d: SaveData): Record<Sword, number> { const n = { solara: 0, umbra: 0 }; for (const l of LEANINGS) if (l.if.every((c) => holds(d, c))) n[l.to]++; return n; }
/** Which sword leaves Kael at the end of Chapter Six: the one he has listened to less. If he has been fair to both, the one whose advice he has just refused. */
export function whoLeaves(d: SaveData): Sword { if (d.flags.umbra_walks) return 'solara'; /* With two players Umbra is one of them. */ const n = leaning(d); return n.solara === n.umbra ? (d.flags.truth_out === 'published' ? 'solara' : 'umbra') : n.solara < n.umbra ? 'solara' : 'umbra'; }
