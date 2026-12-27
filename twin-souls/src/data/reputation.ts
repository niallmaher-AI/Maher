/**
 * What people hear about Kael. A deed is a story flag that says something about how he treats others, so there is no second
 * record that could disagree with the saved game, and saves from before this existed work too.
 *
 * Corin is left out on purpose: what happened to him has no effect in Chapter Two (Niall's decision, 26 December 2026).
 */
import type { Condition } from '../story/Script';

export type Manner = 'mercy' | 'fear' | 'deceit';
/** This many deeds of one kind, and more than of any other, and he is known for it. */
export const KNOWN_AFTER = 2;

export const MANNERS: Record<Manner, { deed: string; known: string }> = {
  mercy: { deed: 'Word will spread: you showed mercy', known: 'People have begun to speak of your mercy' },
  fear: { deed: 'Word will spread: you made them afraid', known: 'People have begun to be afraid of you' },
  deceit: { deed: 'Word will spread: you lied to them', known: 'People have begun to doubt your word' },
};

export interface Deed { manner: Manner; if: Condition[] }
export const DEEDS: Deed[] = [
  { manner: 'mercy', if: [{ flag: 'brannoc_helped' }] },
  // Before talking existed, the patrol could only leave because Brannoc whistled them off.
  { manner: 'mercy', if: [{ flag: 'patrol_dismissed' }, { notFlag: 'kings_fear' }, { notFlag: 'kings_deceit' }] },
  { manner: 'fear', if: [{ flag: 'kings_fear' }] },
  { manner: 'deceit', if: [{ flag: 'kings_deceit' }] },
  { manner: 'fear', if: [{ flag: 'beat_kings_patrol' }] },
  ...(['field', 'soldier', 'road', 'looters', 'lantern', 'quay', 'square', 'queue', 'oldsquare', 'servants', 'graves', 'market', 'orchard', 'riders', 'shingle', 'porters', 'copyists', 'sealers', 'seekers', 'drovers', 'serjeant', 'quarrymen', 'ushers', 'collectors', 'unrelieved', 'wardens', 'courtiers', 'stewards', 'curfew', 'longdead', 'hearthfolk', 'called', 'fordfolk', 'masons'] as const).flatMap((who) => (['mercy', 'fear', 'deceit'] as const).map((manner): Deed => ({ manner, if: [{ flag: `${who}_${manner}` }] }))),
];
