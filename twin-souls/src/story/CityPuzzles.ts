/**
 * The three puzzles of Chapter Three as plain rules: the canal locks, the ringers' ropes and the statues of the kings. Nothing
 * here is drawn, so the tests can solve them. CityLife.ts connects them to the world, and the hints are in data/city.ts.
 */

// --- The locks ---------------------------------------------------------------

/** How many marks deep the water is in the upper, middle and lower pounds. */
export type Marks = [upper: number, middle: number, lower: number];
export const LOCKS_START: Marks = [3, 0, 1];
export const DEEPEST = 3;
/** Wheel 0 lets water from the upper pound into the middle, wheel 1 from the middle into the lower, and wheel 2 pumps the lower into the upper. */
export const FLOWS = [[0, 1], [1, 2], [2, 0]] as const;

/** Turns a wheel once. Returns null if no water can move: the pound it comes from is dry, or the one it goes to is full. */
export function turnWheel(marks: Marks, wheel: number): Marks | null {
  const [from, to] = FLOWS[wheel]; if (marks[from] === 0 || marks[to] === DEEPEST) return null;
  const next: Marks = [...marks]; next[from]--; next[to]++; return next;
}
/** The barge's chain is hooked to a ring at the bottom of the lower pound, so it can be freed only when that is dry. */
export const bargeFree = (m: Marks): boolean => m[2] === 0;
/** Level with both quays, and free. */
export const locksSolved = (m: Marks): boolean => m[1] === 2 && bargeFree(m);
/** How deep the barge floats. While it is chained, it cannot rise by more than a mark. */
export const bargeFloat = (m: Marks): number => (bargeFree(m) ? Math.max(1, m[1]) : 1);
/** The next wheel on the shortest way to the answer, or -1 if it is already solved. */
export function nextWheel(start: Marks): number {
  if (locksSolved(start)) return -1;
  const queue: { marks: Marks; first: number }[] = [{ marks: start, first: -1 }], seen = new Set([start.join()]);
  while (queue.length) {
    const { marks, first } = queue.shift()!;
    for (const wheel of [0, 1, 2]) {
      const next = turnWheel(marks, wheel); if (!next || seen.has(next.join())) continue;
      const way = first < 0 ? wheel : first; if (locksSolved(next)) return way;
      seen.add(next.join()); queue.push({ marks: next, first: way });
    }
  }
  return -1;
}
export const readMarks = (saved: unknown): Marks => { const m = String(saved ?? '').split(',').map(Number); return m.length === 3 && m.every((n) => Number.isInteger(n) && n >= 0 && n <= DEEPEST) ? (m as Marks) : [...LOCKS_START]; };

// --- The ropes ---------------------------------------------------------------

export const PLATES = ['wheatsheaf', 'willow', 'cockerel', 'key'] as const;
/** The order in the ringers' rhyme. The numbers are places in PLATES. */
export const RINGING = [2, 0, 3, 1];
export const readRung = (saved: unknown): number[] => String(saved ?? '').split(',').filter(Boolean).map(Number);
/** Pulls a rope. A wrong one starts the round again. */
export function pull(rung: number[], rope: number): { rung: number[]; right: boolean; done: boolean } {
  const right = RINGING[rung.length] === rope, next = right ? [...rung, rope] : []; return { rung: next, right, done: next.length === RINGING.length };
}

// --- The kings ---------------------------------------------------------------

export const FACING = ['north', 'east', 'south', 'west'] as const;
export const KINGS = ['Aldren', 'Maude', 'Edric', 'Halvard'] as const;
export const KINGS_START = [0, 0, 2, 1];
/** Aldren looks south to his bridge, Maude east to the sunrise, Edric west to the sunset, and Halvard north to his own palace. */
export const KINGS_ANSWER = [2, 1, 3, 0];
export const readKings = (saved: unknown): number[] => { const k = String(saved ?? '').split(',').filter(Boolean).map(Number); return k.length === 4 && k.every((n) => n >= 0 && n < 4) ? k : [...KINGS_START]; };
export const turnKing = (kings: number[], i: number): number[] => kings.map((k, n) => (n === i ? (k + 1) % 4 : k));
export const kingsSolved = (kings: number[]): boolean => kings.every((k, i) => k === KINGS_ANSWER[i]);
