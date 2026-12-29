/**
 * The rules of the two puzzles in the older city. Nothing here knows about 3D, so the tests can try every state.
 */

// --- The five lamps ------------------------------------------------------------

export const LAMP_COUNT = 5;
/** Which lamps burn when Kael first comes to the square. */
export const LAMPS_START = [true, false, false, true, false];
/** The lamps share their oil: a tap turns its own lamp and the one on each side. */
export const turnTap = (lit: readonly boolean[], tap: number): boolean[] => lit.map((on, i) => ([0, 1, LAMP_COUNT - 1].includes((i - tap + LAMP_COUNT) % LAMP_COUNT) ? !on : on));
export const allLit = (lit: readonly boolean[]): boolean => lit.every(Boolean);
/** The shortest set of taps that lights every lamp. The order does not matter, and there is always exactly one answer. */
export function tapsToTurn(lit: readonly boolean[]): number[] {
  for (let set = 0; set < 1 << LAMP_COUNT; set++) { const taps = [...Array(LAMP_COUNT).keys()].filter((i) => set >> i & 1); if (allLit(taps.reduce((l, t) => turnTap(l, t), [...lit]))) return taps; }
  return [];
}
export const readLamps = (saved: unknown): boolean[] => { const s = String(saved ?? ''); return /^[01]{5}$/.test(s) ? [...s].map((c) => c === '1') : [...LAMPS_START]; };
export const writeLamps = (lit: readonly boolean[]): string => lit.map((on) => (on ? '1' : '0')).join('');

// --- Whose is whose ---------------------------------------------------------------

export type Child = 'sun' | 'moon';
export interface Toy { id: string; name: string; whose: Child; /** What Kael sees when he picks it up. */ look: string }
/** Four things, and the bed each belongs on. The clues are all over the street: see data/under.ts. */
export const TOYS: Toy[] = [
  { id: 'lamp', name: 'the night-lamp', whose: 'moon', look: 'A night-lamp, no bigger than an egg. There is a thumb-mark worn into the shutter.' },
  { id: 'boots', name: 'the small boots', whose: 'sun', look: 'Small boots, gone at both toes. There is still mud on them, from a field that is under a city now.' },
  { id: 'jar', name: 'the jar of buttons', whose: 'sun', look: 'A jar of buttons. The lid says ONE HUNDRED AND FORTY-TWO, crossed out, and then ONE HUNDRED AND FORTY-THREE.' },
  { id: 'hare', name: 'the cloth hare', whose: 'moon', look: 'A cloth hare. It has been torn and mended, torn and mended, always in the same very small, very neat stitches.' },
];
/** Where each thing is: on neither bed yet, or on one of them. */
export type Spot = 'shelf' | Child;
export const readToys = (saved: unknown): Spot[] => { const s = String(saved ?? '').split(','); return s.length === TOYS.length && s.every((x) => ['shelf', 'sun', 'moon'].includes(x)) ? s as Spot[] : TOYS.map(() => 'shelf'); };
export const layToy = (at: readonly Spot[], toy: number, bed: Child): Spot[] => at.map((s, i) => (i === toy ? bed : s));
export const toysHome = (at: readonly Spot[]): boolean => at.every((s, i) => s === TOYS[i].whose);
