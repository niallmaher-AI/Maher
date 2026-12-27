/** What the puzzles ask of two, chapter by chapter. See Together.ts for how it is used. */
import type { Chapter } from '../../game/GameState';
import type { Condition } from '../../story/Script';
import type { Who } from './Messages';

export interface Plate { at: [number, number, number]; sign: 'sun' | 'moon' }
export interface Gate {
  chapter: Chapter;
  /** Which deeds: `i:` and the name of an interaction. */
  keys: RegExp;
  if?: Condition[];
  /** Only this hero can do it. Kael is 0 and Umbra is 1. */
  only?: Who; wrong?: string;
  /** The other one has to stand here meanwhile. */
  hold?: Plate;
  /** Both have to be within so many metres of each other. */
  near?: number;
  missing?: string;
  /** Here Umbra cannot take Kael along when she dashes: x from, x to, z from, z to. */
  apart?: [number, number, number, number];
}
const KAEL = 0, UMBRA = 1, HALL = -20;
const LIGHT: Plate = { at: [17.6, HALL, 62.9], sign: 'sun' }, EDGE: Plate = { at: [20, HALL, 17.2], sign: 'sun' };

export const GATES: Gate[] = [
  // Chapter One. The signs over the crypt: the sun answers to one sword, the moon to the other, and the blades to both.
  { chapter: 1, keys: /^i:rune_sun$/, only: KAEL, wrong: 'The sun does not know Umbra\'s hand. It is waiting for Solara, and Kael carries her.' },
  { chapter: 1, keys: /^i:rune_moon$/, only: UMBRA, wrong: 'The moon stays cold under Kael\'s hand. It is waiting for Umbra.' },
  { chapter: 1, keys: /^i:rune_blades$/, near: 3.5, missing: 'Two blades, crossed. One hand is not enough: both of you have to stand here.' },
  // The light comes in only while somebody stands on the plate beside the flame. Two of the mirrors know Kael, and one knows Umbra.
  { chapter: 1, keys: /^i:mirror_[02]$/, only: KAEL, wrong: 'This mirror is bright, and turns only for Kael.', hold: LIGHT, missing: 'The mirror will not move while the flame is covered. Umbra has to stand on the plate with the sun, beside the flame.' },
  { chapter: 1, keys: /^i:mirror_1$/, only: UMBRA, wrong: 'This mirror is dark, and turns only for Umbra.', hold: LIGHT, missing: 'The mirror will not move while the flame is covered. Kael has to stand on the plate with the sun, beside the flame.' },
  // The far stone breaks only for Umbra, while Kael keeps the light at the edge of the chasm. Then he has little time for the other two.
  { chapter: 1, keys: /^i:obelisk_2$/, if: [{ flag: 'trial_light' }, { notFlag: 'shadow_solved' }], only: UMBRA, wrong: 'Light passes straight through this stone. It breaks only for Umbra.', hold: EDGE, missing: 'The stone drinks the dark as fast as Umbra strikes it. Kael has to stand on the plate with the sun, at the edge of the chasm.', apart: [11, 29, 2, 24] },
  { chapter: 1, keys: /^i:obelisk_[01]$/, only: KAEL, wrong: 'This stone is as dark as Umbra is. It breaks only for Kael.' },
];
