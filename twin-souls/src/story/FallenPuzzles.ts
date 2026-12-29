/**
 * The rules of Chapter Nine that can be tested without 3D: who holds which street, hide and seek in the Court of Kings, and which
 * streets are in trouble at dawn.
 */

// --- The baker's map -----------------------------------------------------------------

/** Those who have come to hold the city. Each has a loaf of their own on the baker's map. */
export type Company = 'dead' | 'sixty' | 'harrowmere' | 'camp' | 'bakers';
export const COMPANIES: Company[] = ['dead', 'sixty', 'harrowmere', 'camp', 'bakers'];
/** The five streets, in the order in which they lie, from south to north. Streets that follow one another here are next to each other. */
export type Street = 'gate' | 'lantern' | 'rope' | 'bridge' | 'lane';
export const STREETS: Street[] = ['gate', 'lantern', 'rope', 'bridge', 'lane'];
/** Who stands where: one company for each street, in the order of STREETS. */
export type Posting = Company[];
export const POSTING_START: Posting = ['bakers', 'dead', 'camp', 'harrowmere', 'sixty'];

const at = (p: Posting, who: Company): number => p.indexOf(who), beside = (p: Posting, a: Company, b: Company): boolean => Math.abs(at(p, a) - at(p, b)) === 1;
/** What each company has asked for. */
export const WISHES: Record<Company, (p: Posting) => boolean> = {
  dead: (p) => !['bridge', 'lantern', 'lane'].includes(STREETS[at(p, 'dead')]),
  sixty: (p) => beside(p, 'sixty', 'dead'),
  harrowmere: (p) => ['rope', 'bridge'].includes(STREETS[at(p, 'harrowmere')]),
  camp: (p) => beside(p, 'camp', 'bakers'),
  bakers: (p) => ['lantern', 'lane'].includes(STREETS[at(p, 'bakers')]),
};
export const unhappy = (p: Posting): Company[] => COMPANIES.filter((c) => !WISHES[c](p));
export const postingRight = (p: Posting): boolean => unhappy(p).length === 0;
export function everyPosting(left: Company[] = COMPANIES): Posting[] { return left.length ? left.flatMap((c) => everyPosting(left.filter((x) => x !== c)).map((rest) => [c, ...rest])) : [[]]; }
export const POSTING_ANSWER: Posting = everyPosting().find(postingRight)!;
export const trade = (p: Posting, i: number, j: number): Posting => p.map((c, k) => (k === i ? p[j] : k === j ? p[i] : c));
export function readPosting(saved: unknown): Posting { const list = String(saved ?? '').split(',') as Company[]; return list.length === COMPANIES.length && COMPANIES.every((c) => list.includes(c)) ? list : [...POSTING_START]; }
/** The next two streets whose loaves should change places, or null when all is well. */
export function nextTrade(p: Posting): [number, number] | null { const i = p.findIndex((c, k) => c !== POSTING_ANSWER[k]); return i < 0 ? null : [i, p.indexOf(POSTING_ANSWER[i])]; }

// --- Dawn ------------------------------------------------------------------------------

type Flags = Record<string, unknown>;
/** Why each company can hold its street by itself. Each is a choice that Kael has made, and the last can still be made in this chapter. */
export const STRENGTH: Record<Company, (f: Flags) => boolean> = {
  dead: (f) => f.debt !== 'stood', sixty: (f) => f.marshal_fate === 'spared', harrowmere: (f) => !!f.corin_saved, camp: (f) => f.camp_dead === 'in', bakers: (f) => !!f.fk_lamps_done,
};
/** Nobody has to run to more than two streets in one morning. The others hold, and pay for it. */
export const MOST_CALLS = 2;
export const short = (f: Flags): Company[] => COMPANIES.filter((c) => !STRENGTH[c](f));
export const calls = (f: Flags): Company[] => short(f).slice(0, MOST_CALLS);

// --- Hide and seek ------------------------------------------------------------------------

/** Where a small person can hide in the Court of Kings. The first four are behind the statues. */
export type Hide = 'aldren' | 'maude' | 'edric' | 'halvard' | 'barrel' | 'cart' | 'yew';
export const HIDES: Hide[] = ['aldren', 'maude', 'edric', 'halvard', 'barrel', 'cart', 'yew'];
/** Where she hides, one after another. */
export const ROUNDS: Hide[] = ['edric', 'barrel', 'maude'];
export type Told = 'found' | 'warmer' | 'colder' | 'cold';
/** What she calls out when somebody has looked in a place. `was` is how far off the last look was. */
export function look(round: number, where: Hide, distance: number, was: number | null): Told { return ROUNDS[round] === where ? 'found' : was === null || Math.abs(distance - was) < 0.5 ? 'cold' : distance < was ? 'warmer' : 'colder'; }
export const readRound = (saved: unknown): number => { const n = Number(saved ?? 0); return Number.isInteger(n) && n >= 0 && n <= ROUNDS.length ? n : 0; };
