/**
 * The rules of the three puzzles on Greywater: the red wax, the five letters, and the catalogue wheels. Nothing here knows
 * about 3D, so the tests can try every state. Each has a start, a check for the answer, and a next step for the hints.
 */

// --- The wax ---------------------------------------------------------------------

/** How much the two ladles hold, and how much the mould wants. */
export const LADLES = { big: 5, small: 3 }, WANTED = 4;
export interface Wax { big: number; small: number }
export type WaxMove = 'fill_big' | 'fill_small' | 'empty_big' | 'empty_small' | 'big_to_small' | 'small_to_big';
export const WAX_MOVES: WaxMove[] = ['fill_big', 'fill_small', 'empty_big', 'empty_small', 'big_to_small', 'small_to_big'];
export const WAX_START: Wax = { big: 0, small: 0 };
export function pourWax({ big, small }: Wax, move: WaxMove): Wax {
  if (move === 'fill_big') return { big: LADLES.big, small }; if (move === 'fill_small') return { big, small: LADLES.small };
  if (move === 'empty_big') return { big: 0, small }; if (move === 'empty_small') return { big, small: 0 };
  const down = move === 'big_to_small', n = down ? Math.min(big, LADLES.small - small) : Math.min(small, LADLES.big - big); return down ? { big: big - n, small: small + n } : { big: big + n, small: small - n };
}
export const waxReady = (w: Wax): boolean => w.big === WANTED;
/** The shortest way from here to four measures in the large ladle. Empty if they are there already. */
export function waxSteps(from: Wax): WaxMove[] {
  const key = (w: Wax) => `${w.big},${w.small}`, seen = new Set([key(from)]); let edge: { w: Wax; way: WaxMove[] }[] = [{ w: from, way: [] }];
  while (edge.length) {
    const next: typeof edge = [];
    for (const { w, way } of edge) { if (waxReady(w)) return way; for (const m of WAX_MOVES) { const to = pourWax(w, m); if (!seen.has(key(to))) { seen.add(key(to)); next.push({ w: to, way: [...way, m] }); } } }
    edge = next;
  }
  return [];
}
export const readWax = (saved: unknown): Wax => { const m = /^([0-5]),([0-3])$/.exec(String(saved ?? '')); return m ? { big: +m[1], small: +m[2] } : { ...WAX_START }; };
export const writeWax = (w: Wax): string => `${w.big},${w.small}`;

// --- The five letters ----------------------------------------------------------------

export interface Letter { name: string; /** What Kael sees when he takes it down. */ look: string }
/** In the order in which they were really sealed. The King has only one seal, and it has not worn well. */
export const LETTERS: Letter[] = [
  { name: 'the letter about the levy', look: 'The levy of the western shires. The seal is perfect: a ring, and a crown in it with five points.' },
  { name: 'the letter about the Keeper', look: 'Miss Constance Vellacott is to have the keys of Greywater. The crown has five points, and there is a nick in the ring round it.' },
  { name: 'the letter about the chisel', look: 'Certain lines are to be cut from a stone. It says that it is eight hundred years old. There is a nick in the ring, and the crown has lost a point.' },
  { name: 'the letter about the squire', look: 'A squire named Kael is to go to the Ninth Banner, and be watched. The ring is nicked, and the crown has lost two points.' },
  { name: 'the letter about the village', look: 'Harrowmere is to be emptied, and Kael is to be told to do it. Nick, and a crack, and only two points left on the crown.' },
];
/** The order in which they hang when Kael finds them: by the dates that are written on them. Two of those are lies. */
export const LETTERS_START = [2, 4, 0, 3, 1];
export const readLetters = (saved: unknown): number[] => { const n = String(saved ?? '').split(',').map(Number); return n.length === LETTERS.length && LETTERS.every((_, i) => n.includes(i)) ? n : [...LETTERS_START]; };
/** The letters on two clips change places. */
export const swapLetters = (on: readonly number[], a: number, b: number): number[] => on.map((l, i) => (i === a ? on[b] : i === b ? on[a] : l));
export const lettersRight = (on: readonly number[]): boolean => on.every((l, i) => l === i);

// --- The catalogue -----------------------------------------------------------------------

export interface Wheel { asks: string; words: string[]; answer: number }
/** Everybody in the closed shelf is filed under three words. */
export const CATALOGUE: Wheel[] = [
  { asks: 'WHERE BORN', words: ['OSTREY', 'HARROWMERE', 'CAIRNHOLD', 'LOW FERRY', 'NOT KNOWN'], answer: 3 },
  { asks: 'WHICH BANNER', words: ['FIRST', 'FOURTH', 'SEVENTH', 'TWELFTH', 'NINTH'], answer: 4 },
  { asks: 'WHAT HE DID', words: ['OBEYED', 'RAN AWAY', 'REFUSED', 'FELL', 'DID NOTHING'], answer: 2 },
];
export const WHEELS_START = [0, 0, 0];
export const readWheels = (saved: unknown): number[] => { const s = String(saved ?? ''); return /^[0-4],[0-4],[0-4]$/.test(s) ? s.split(',').map(Number) : [...WHEELS_START]; };
export const turnWheel = (at: readonly number[], wheel: number): number[] => at.map((k, i) => (i === wheel ? (k + 1) % CATALOGUE[i].words.length : k));
export const catalogueRight = (at: readonly number[]): boolean => at.every((k, i) => k === CATALOGUE[i].answer);
