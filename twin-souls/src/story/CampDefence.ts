/**
 * The rules of the defence, with no 3D in them: what the walls are worth, how many are coming, who gets through, and what is
 * left standing in the morning. CampFinale.ts shows it, and the tests play it.
 *
 * Every gap HOLDS so much. Tam counts how many are coming, and that is the LOAD. Where Kael stands there is always a fight,
 * and the better the gap holds, the fewer he meets. Any other gap that holds less than its load is broken, and he has to go there.
 */
import type { PieceId } from '../data/buildables';
import type { Difficulty } from '../data/balance';
import type { Placed } from '../building/BuildPlan';
import { GAPS, gapOf, GAP_WIDTH, LINES, WALL_Z, type GapId } from '../world/CampShape';

/** What one piece is worth across its two metres. Pieces that are not here do not stop anybody. */
export const WORTH: Partial<Record<PieceId, number>> = { fence: 1, doorway: 1, window: 2, wall: 2, barricade: 2, stone_wall: 3 };
export const DEFENCE = {
  /** Only the two best pieces of each strip count. */
  deep: 2,
  /** A strip with nothing in it lets them round the end of everything else. */
  openShare: 0.5,
  fire: 2,
  /** Each barricade in front of Kael tires those who climb it by this share of their health, but never more than `tired` in all. */
  climb: 0.06, tired: 0.3,
  /** Settled households sleep, and whoever has slept stands better. */
  slept: 1,
  /** Once the dead stand in the gaps, or out in the field instead. */
  deadIn: 6, deadOut: 0.6,
  /** Story difficulty sends fewer. */
  story: 0.7,
};

/** Who can be asked to stand at a gap, and what they are worth there. */
export const HELPERS = { idony: 5, corin: 4, brannoc: 4, hesper: 3, baker: 3, townswoman: 3 } as const;
export type HelperId = keyof typeof HELPERS;
export const HELPER_IDS = Object.keys(HELPERS) as HelperId[];

export type Night = 1 | 2 | 3;
const LOADS: Record<Night, Record<GapId, number>> = { 1: { west: 3, road: 8, east: 2 }, 2: { west: 11, road: 8, east: 7 }, 3: { west: 14, road: 18, east: 12 } };

export interface Situation {
  night: Night; pieces: readonly Placed[]; posted: Partial<Record<HelperId, GapId>>;
  settled: boolean; dead: 'in' | 'out' | null; difficulty: Difficulty;
}

/** The strip of the gap that a piece closes, from 0 to 3, or null if it closes none. It has to run along the wall. */
export function stripOf(p: Pick<Placed, 'x' | 'z' | 'level' | 'turn'>, gap: GapId): number | null {
  if (p.level !== 0 || p.turn % 2 !== 0 || !LINES.includes(p.z)) return null;
  const i = (p.x - (gapOf(gap).x - GAP_WIDTH / 2 + 1)) / 2; return Number.isInteger(i) && i >= 0 && i < GAP_WIDTH / 2 ? i : null;
}
export const inGap = (pieces: readonly Placed[], gap: GapId): Placed[] => pieces.filter((p) => WORTH[p.kind] && stripOf(p, gap) !== null);
const firesIn = (pieces: readonly Placed[], gap: GapId) => pieces.filter((p) => p.kind === 'campfire' && Math.abs(p.x - gapOf(gap).x) < GAP_WIDTH / 2 && Math.abs(p.z - WALL_Z) < 6).length;

export function strips(pieces: readonly Placed[], gap: GapId): number[] {
  const list: number[][] = [[], [], [], []]; for (const p of inGap(pieces, gap)) list[stripOf(p, gap)!].push(WORTH[p.kind]!);
  return list.map((l) => l.sort((a, b) => b - a).slice(0, DEFENCE.deep).reduce((n, w) => n + w, 0));
}
/** What the walls alone are worth. */
export function wallsWorth(pieces: readonly Placed[], gap: GapId): number {
  const s = strips(pieces, gap), sum = s.reduce((n, w) => n + w, 0); return s.some((w) => !w) ? Math.floor(sum * DEFENCE.openShare) : sum;
}
export function holds(s: Situation, gap: GapId): number {
  const people = HELPER_IDS.filter((h) => s.posted[h] === gap);
  return wallsWorth(s.pieces, gap) + (firesIn(s.pieces, gap) ? DEFENCE.fire : 0) + people.reduce((n, h) => n + HELPERS[h] + (s.settled ? DEFENCE.slept : 0), 0) + (s.night === 3 && s.dead === 'in' ? DEFENCE.deadIn : 0);
}
export function load(s: Pick<Situation, 'night' | 'dead' | 'difficulty'>, gap: GapId): number {
  return Math.max(1, Math.round(LOADS[s.night][gap] * (s.difficulty === 'story' ? DEFENCE.story : 1) * (s.night === 3 && s.dead === 'out' ? DEFENCE.deadOut : 1)));
}

export interface Fight { gap: GapId; /** From 1 to 3. */ foes: number; /** The share of their health that climbing has cost them. */ tired: number; broken: boolean }
export interface Outcome { fights: Fight[]; broken: GapId[]; lost: Placed[]; report: { gap: GapId; holds: number; load: number; held: boolean; lost: number }[] }

/** The whole night, worked out from where Kael chose to stand. Nothing here is left to chance, so the player can plan it. */
export function playNight(s: Situation, stand: GapId): Outcome {
  const report = GAPS.map(({ id }) => { const h = holds(s, id), l = load(s, id); return { gap: id, holds: h, load: l, held: h >= l, lost: losses(s.pieces, id, l, h < l) }; });
  const tired = (gap: GapId) => Math.min(DEFENCE.tired, inGap(s.pieces, gap).filter((p) => p.kind === 'barricade').length * DEFENCE.climb);
  const over = (gap: GapId) => { const r = report.find((q) => q.gap === gap)!; return r.load - r.holds; }, broken = report.filter((r) => r.gap !== stand && !r.held).map((r) => r.gap);
  return {
    fights: [{ gap: stand, foes: 1 + (over(stand) > 0 ? 1 : 0) + (over(stand) > 6 ? 1 : 0), tired: tired(stand), broken: false }, ...broken.map((gap): Fight => ({ gap, foes: over(gap) > 5 ? 2 : 1, tired: tired(gap), broken: true }))],
    broken, lost: report.flatMap((r) => weakest(s.pieces, r.gap).slice(0, r.lost)), report: report.map((r) => ({ ...r, held: r.held || r.gap === stand })),
  };
}
/** How many pieces a gap loses in the night. */
function losses(pieces: readonly Placed[], gap: GapId, coming: number, broken: boolean): number { return Math.min(inGap(pieces, gap).length, Math.floor(coming / 5) + (broken ? 2 : 0)); }
/** The first to go are the furthest out, and of those the weakest. */
function weakest(pieces: readonly Placed[], gap: GapId): Placed[] { return [...inGap(pieces, gap)].sort((a, b) => a.z - b.z || WORTH[a.kind]! - WORTH[b.kind]! || a.x - b.x); }

/** In words, for the sign at each gap. */
export function verdict(s: Situation, gap: GapId): string {
  const h = holds(s, gap), l = load(s, gap), open = strips(s.pieces, gap).filter((w) => !w).length;
  return `It holds ${h}. Tam counts ${l}. ${h >= l ? 'That will do.' : open === 4 ? 'There is nothing in it at all.' : open ? `${['', 'One stretch of it is', 'Two stretches of it are', 'Three stretches of it are'][open]} still open, and they will come round the end.` : `It wants ${l - h} more.`}`;
}

// --- The five households ----------------------------------------------------------------------------

export const HOUSEHOLDS = [
  { id: 'oakes', name: 'the Oakes family', bundle: 'the Oakes\' bundle', look: 'Two very small blankets, both damp. The Oakes have twins of three weeks old, and they want to be beside the fire or beside the healer.' },
  { id: 'pardoe', name: 'old Pardoe', bundle: 'Pardoe\'s bundle', look: 'One blanket and a great many bottles. Pardoe snores. Everybody has told me so. Nobody with a baby can be put next to him.' },
  { id: 'lisle', name: 'the Lisles', bundle: 'the Lisles\' bundle', look: 'It smells of goat, because of the goat. A goat wants a wall behind it, so the Lisles must have one of the two ends.' },
  { id: 'gannet', name: 'the Gannets', bundle: 'the Gannets\' bundle', look: 'Good linen, folded by somebody who was angry. The Gannets have not spoken to the Lisles since a wedding, and cannot be next to them.' },
  { id: 'tunny', name: 'Widow Tunny', bundle: 'Widow Tunny\'s bundle', look: 'Very neat, and very light. She is Mistress Gannet\'s sister, and will not sleep unless she is next to her. And she must have the fire, for her legs.' },
] as const;
export const PITCH_NAMES = ['beside the healer\'s house', 'by the wood-stack', 'beside the fire', 'by the well', 'under the inn wall'];
const [OAKES, PARDOE, LISLE, GANNET, TUNNY] = [0, 1, 2, 3, 4];
/** Every rule that somebody has asked for. `at[household]` is the pitch, or -1 while the bundle is still on the cart. */
export const WISHES: { says: string; ok: (at: readonly number[]) => boolean }[] = [
  { says: 'The Oakes babies are cold, or they are ill, and either way they are crying.', ok: (at) => at[OAKES] === 0 || at[OAKES] === 2 },
  { says: 'Pardoe has started, and so have the babies.', ok: (at) => Math.abs(at[OAKES] - at[PARDOE]) > 1 },
  { says: 'The goat has nothing behind it, and does not like it.', ok: (at) => at[LISLE] === 0 || at[LISLE] === 4 },
  { says: 'The Gannets and the Lisles are looking at each other across a rope.', ok: (at) => Math.abs(at[GANNET] - at[LISLE]) > 1 },
  { says: 'Widow Tunny is sitting up, looking for her sister.', ok: (at) => Math.abs(at[TUNNY] - at[GANNET]) === 1 },
  { says: 'Widow Tunny\'s legs are cold.', ok: (at) => at[TUNNY] === 2 },
];
export const readPitches = (saved: unknown): number[] => { const list = String(saved ?? '').split(',').map(Number); return HOUSEHOLDS.map((_, i) => (Number.isInteger(list[i]) && list[i] >= 0 && list[i] < 5 && String(saved ?? '') !== '' ? list[i] : -1)); };
export const allPlaced = (at: readonly number[]): boolean => at.every((p) => p >= 0);
export const allSettled = (at: readonly number[]): boolean => allPlaced(at) && new Set(at).size === 5 && WISHES.every((w) => w.ok(at));
/** The one way in which everybody sleeps. */
export const SETTLED: number[] = (() => {
  const out: number[][] = [], go = (at: number[]) => { if (at.length === 5) { if (allSettled(at)) out.push(at); return; } for (let p = 0; p < 5; p++) if (!at.includes(p)) go([...at, p]); }; go([]);
  if (out.length !== 1) throw new Error(`The households can be settled in ${out.length} ways`); return out[0];
})();
