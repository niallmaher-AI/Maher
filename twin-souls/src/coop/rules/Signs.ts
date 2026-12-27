/**
 * The puzzle of the four stones. It cannot be solved alone, because of who sees what:
 *
 *   - Each stone can be turned by one hero only.
 *   - The sign that a stone NEEDS burns in the air above it, and only the OTHER hero can see it.
 *
 * So each player holds the answer to the other's stones, and has to say it out loud. This is called an information gap, and
 * it is what makes people talk to each other. The rules are here, with no 3D, so that they can be tested.
 */
import { randomFrom } from '../../world/Noise';
import type { Glyph } from '../../world/Materials';
import { STONES } from '../HillShape';

export const SIGNS: Glyph[] = ['sun', 'moon', 'crown', 'blades'];
export const SIGN_NAMES = ['the sun', 'the moon', 'the crown', 'the crossed swords'];

/** What each stone needs. It differs from game to game, so that nobody can remember the answer. */
export function needed(seed: number): number[] { const r = randomFrom(seed * 7 + 3); return STONES.map(() => Math.floor(r() * SIGNS.length)); }
/** Every stone starts wrong. */
export function startSigns(seed: number): number[] { const r = randomFrom(seed * 13 + 5); return needed(seed).map((n) => (n + 1 + Math.floor(r() * (SIGNS.length - 1))) % SIGNS.length); }
export const solved = (seed: number, now: number[]): boolean => needed(seed).every((n, i) => n === now[i]);

/** Hints come only when asked for, and each says a little more than the last. */
export function hint(asked: number, seed: number, now: number[]): string {
  if (asked <= 0) return 'Each of you sees different signs burning above the stones. A sign that you can see is not for you.';
  if (asked === 1) return 'The sign above a stone is the one that it wants. Whoever sees it cannot turn that stone, so tell your friend which stone, and which sign.';
  const need = needed(seed), i = need.findIndex((n, k) => n !== now[k]);
  return i < 0 ? 'Every stone is right. Now put your hands on the beacon together.' : `Turn ${STONES[i].name} to ${SIGN_NAMES[need[i]]}.`;
}
