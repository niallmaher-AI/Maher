/**
 * The rules of the two puzzles on the moor: the way over the Moss, and the balance at the quarry gate. Nothing here knows about
 * 3D, so the tests can try every state. Each has a start, a check for the answer, and a next step for the hints.
 */
import { ACROSS, DOWN, TUSSOCK, TUSSOCKS } from '../world/MoorShape';

// --- The Moss ------------------------------------------------------------------------

/**
 * What grows on each tussock. Every one of them holds for somebody who comes from the right kind: gorse, then heather, then cotton,
 * and then gorse again. The first row here is the southernmost, where Kael starts. There is exactly one way over.
 */
export type Flower = 'gorse' | 'heather' | 'cotton';
export const ORDER: Flower[] = ['gorse', 'heather', 'cotton'];
const KIND: Record<string, Flower> = { G: 'gorse', H: 'heather', C: 'cotton' };
export const FLOWERS: Flower[][] = ['HGCGG', 'CHCGH', 'HCHHG', 'CHGCH', 'HCGCC', 'GCHGG'].map((row) => [...row].map((c) => KIND[c]));

export interface Cell { col: number; row: number }
const same = (a: Cell, b: Cell) => a.col === b.col && a.row === b.row;
/**
 * Which tussock somebody is standing on, or null for solid ground. Nobody counts as having moved until he is `margin` past the edge,
 * so that cutting a corner a little does not drop him in the bog.
 */
export function cellAt(x: number, z: number, margin = 0): Cell | null {
  if (z < TUSSOCKS.minZ + margin || z > TUSSOCKS.maxZ - margin) return null;
  const u = (x - TUSSOCKS.minX) / TUSSOCK, v = (z - TUSSOCKS.minZ) / TUSSOCK, col = Math.max(0, Math.min(ACROSS - 1, Math.floor(u))), row = Math.max(0, Math.min(DOWN - 1, Math.floor(v))), m = margin / TUSSOCK;
  return (col > 0 && u - col < m) || (col < ACROSS - 1 && col + 1 - u < m) || (row > 0 && v - row < m) || (row < DOWN - 1 && row + 1 - v < m) ? null : { col, row };
}
export type Step = 'firm' | 'back' | 'sinks';
/** What happens when somebody who has come by `way` steps on to a tussock. He may always go back the way that he came. */
export function stepOn(way: Cell[], to: Cell): Step {
  const last = way.at(-1); if (last && same(last, to)) return 'firm'; if (way.length > 1 && same(way[way.length - 2], to)) return 'back';
  if (FLOWERS[to.row][to.col] !== ORDER[way.length % 3]) return 'sinks';
  return last ? (Math.abs(last.col - to.col) + Math.abs(last.row - to.row) === 1 ? 'firm' : 'sinks') : to.row === 0 ? 'firm' : 'sinks';
}
/** Every way over from here, never treading on the same tussock twice. The tests check that there is one. */
export function waysOver(way: Cell[] = []): Cell[][] {
  const last = way.at(-1); if (last?.row === DOWN - 1) return [way];
  const next: Cell[] = last ? [[0, 1], [1, 0], [-1, 0], [0, -1]].map(([c, r]) => ({ col: last.col + c, row: last.row + r })) : Array.from({ length: ACROSS }, (_, col) => ({ col, row: 0 }));
  return next.filter((c) => c.col >= 0 && c.col < ACROSS && c.row >= 0 && c.row < DOWN && !way.some((w) => same(w, c)) && stepOn(way, c) === 'firm').flatMap((c) => waysOver([...way, c]));
}
export const WAY_OVER: Cell[] = waysOver()[0];
/** The next tussock for somebody who has come this far. If he has wandered off the way, the one that he should go back to. */
export function nextTussock(way: Cell[]): { cell: Cell; back: boolean } {
  let n = 0; while (n < way.length && same(way[n], WAY_OVER[n])) n++;
  return n < way.length && way.length > 1 ? { cell: way[way.length - 2], back: true } : { cell: WAY_OVER[Math.min(n, WAY_OVER.length - 1)], back: false };
}

// --- The balance ------------------------------------------------------------------------

/** The block in the near pan, and the three loose weights, in the smith's own measure. */
export const BLOCK = 11, WEIGHTS = [9, 3, 1];
/** Where each weight is: on the grass, in the far pan against the block, or in the near pan with it. */
export type Pan = 'grass' | 'far' | 'near';
export const PANS: Pan[] = ['grass', 'far', 'near'];
export const PANS_START: Pan[] = ['grass', 'grass', 'grass'];
/** More than nothing if the block's side is the heavier. The gate opens at exactly nothing. */
export const lean = (at: Pan[]): number => BLOCK + at.reduce((sum, p, i) => sum + (p === 'near' ? WEIGHTS[i] : p === 'far' ? -WEIGHTS[i] : 0), 0);
export const balanced = (at: Pan[]): boolean => lean(at) === 0;
export const movePan = (at: Pan[], weight: number): Pan[] => at.map((p, i) => (i === weight ? PANS[(PANS.indexOf(p) + 1) % 3] : p));
export const PANS_RIGHT: Pan[] = PANS.flatMap((a) => PANS.flatMap((b) => PANS.map((c) => [a, b, c]))).find(balanced)!;
export const readPans = (saved: unknown): Pan[] => { const at = String(saved ?? '').split(',') as Pan[]; return at.length === 3 && at.every((p) => PANS.includes(p)) ? at : [...PANS_START]; };
