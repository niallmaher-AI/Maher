/**
 * The defence of the hill, as arithmetic. The rule is short enough to say in one breath:
 *
 *   Two of the dead always get through. Every gap that is not closed lets in one more.
 *
 * A gap is closed when all three of its squares have something standing in them. What it was built from decides the rest:
 * barricades wound whoever comes through, timber is broken by each wave, and stone stands.
 */
import { PIECES, type PieceId } from '../../data/buildables';
import type { SavedPiece } from '../../building/BuildPlan';
import type { AppearanceId } from '../../data/enemies';
import { GAPS, WALL_Z } from '../HillShape';

export const WAVES = 3;
/** The fire: how much it holds, what it has when it is lit, what it burns, and what feeding it does. */
export const FIRE = { full: 100, lit: 60, perRound: 6, perRoundMinded: 3, secondsPerPoint: 6, /** Between waves it never burns lower than this. */ embers: 40, perFeed: 18, feedCost: 2, /** After a lost fight it is built up to at least this. */ again: 60 };

const STOPS = new Set<PieceId>(['wall', 'stone_wall', 'window', 'doorway', 'fence', 'barricade']);
const SPARED = new Set<PieceId>(['stone_wall']);
/** How soon a piece breaks. The flimsiest goes first. */
const STRENGTH: Partial<Record<PieceId, number>> = { fence: 1, barricade: 2, doorway: 3, window: 4, wall: 5 };

export interface GapState { closed: boolean; /** How many of its three squares are filled. */ filled: number; stakes: boolean; pieces: SavedPiece[] }
export function readGaps(built: readonly SavedPiece[]): GapState[] {
  return GAPS.map((g) => {
    const pieces = built.filter(([kind, x, z, level]) => STOPS.has(kind) && level === 0 && Math.abs(z - WALL_Z) <= 2 && Math.abs(x - g.x) < 3.1);
    // Only pieces that stand ACROSS the gap close it. Their turn is even: they run from east to west.
    const across = pieces.filter((p) => p[4] % 2 === 0), filled = [-2, 0, 2].filter((d) => across.some(([, x]) => x === g.x + d)).length;
    return { filled, closed: filled === 3, stakes: across.some(([k]) => k === 'barricade'), pieces };
  });
}

/** What a wave knocks down once it is beaten: one more timber piece at each gap every time, the flimsiest first. */
export function breaks(built: readonly SavedPiece[], wave: number): SavedPiece[] {
  return readGaps(built).flatMap((g) => g.pieces.filter(([k]) => !SPARED.has(k)).sort((a, b) => STRENGTH[a[0]]! - STRENGTH[b[0]]!).slice(0, wave));
}

export interface Move { name: string; power: number; telegraph: string }
export interface FoeDef { id: string; name: string; look: AppearanceId; health: number; armour: number; weakness: 'light' | 'shadow' | null; quick: Move; heavy: Move; /** Its heavy blow comes every this many turns. */ every: number }
/** PLACEHOLDER: they borrow the figures of the dead in the one-player game. The names are new, so that nothing there is given away. */
export const FOES = {
  walker: { id: 'walker', name: 'Barrow Walker', look: 'forsakenVillager', health: 52, armour: 0, weakness: 'light', every: 3, quick: { name: 'Clutch', power: 17, telegraph: 'reaches out' }, heavy: { name: 'Wail', power: 30, telegraph: 'draws a long breath it does not need' } },
  sword: { id: 'sword', name: 'Barrow Soldier', look: 'forsakenSoldier', health: 64, armour: 2, weakness: 'shadow', every: 3, quick: { name: 'Rusted cut', power: 20, telegraph: 'lifts its blade' }, heavy: { name: 'Two-handed swing', power: 36, telegraph: 'raises its blade high in both hands' } },
  spear: { id: 'spear', name: 'Barrow Spear', look: 'spearman', health: 70, armour: 2, weakness: 'light', every: 2, quick: { name: 'Thrust', power: 21, telegraph: 'lowers its spear' }, heavy: { name: 'Long thrust', power: 38, telegraph: 'draws its spear right back' } },
  shield: { id: 'shield', name: 'Barrow Shield', look: 'shieldbearer', health: 76, armour: 4, weakness: 'shadow', every: 3, quick: { name: 'Edge of the shield', power: 19, telegraph: 'comes on behind its shield' }, heavy: { name: 'Charge', power: 36, telegraph: 'sets its shoulder to its shield' } },
  captain: { id: 'captain', name: 'Barrow Captain', look: 'firstRank', health: 180, armour: 4, weakness: null, every: 2, quick: { name: 'Sweep', power: 25, telegraph: 'swings its great sword idly' }, heavy: { name: 'Felling blow', power: 48, telegraph: 'lifts its great sword over its head' } },
} satisfies Record<string, FoeDef>;
export type FoeId = keyof typeof FOES;

/** Who comes, in the order in which they get through. */
const COMING: FoeId[][] = [['walker', 'sword', 'walker', 'sword'], ['spear', 'shield', 'walker', 'sword'], ['captain', 'spear', 'sword', 'shield']];
/** Barricades take this share off the health of everybody, for each gap that has any. */
export const WOUND = 0.06;

export interface Assault { foes: FoeId[]; /** 1 is unhurt. */ health: number; closed: number; words: string }
/** `hurried`: the wounded went down the road, and the garrison's first riders reach the captain before he reaches you. */
export function assault(built: readonly SavedPiece[], wave: number, hurried = false): Assault {
  const gaps = readGaps(built), open = gaps.filter((g) => !g.closed).length, stakes = gaps.filter((g) => g.closed && g.stakes).length, closed = GAPS.length - open;
  const foes = COMING[Math.min(wave, WAVES) - 1].slice(0, Math.min(4, 2 + open));
  const early = hurried && wave >= WAVES, walls = open === 0 ? 'All three gaps hold. Two of them climb over.' : open === 3 ? 'Nothing stands in their way.' : `${gaps.map((g, i) => (g.closed ? '' : GAPS[i].name)).filter(Boolean).join(' and ').replace(/^t/, 'T')} ${open === 1 ? 'is' : 'are'} open, and they pour through.`;
  return { foes, health: (1 - stakes * WOUND) * (early ? 0.85 : 1), closed, words: `${walls}${stakes ? ' The stakes have done their work.' : ''}${early ? ' The first riders have cut at them from behind.' : ''}` };
}
/** One line for the objective: how the walls stand now. */
export const wallsInWords = (built: readonly SavedPiece[]): string => readGaps(built).map((g, i) => `${GAPS[i].name.replace('the ', '').replace(/^./, (c) => c.toUpperCase())}: ${g.closed ? 'closed' : `${g.filled} of 3`}`).join('\n');
export const price = (p: SavedPiece): Partial<Record<'timber' | 'stone', number>> => PIECES[p[0]].cost;
