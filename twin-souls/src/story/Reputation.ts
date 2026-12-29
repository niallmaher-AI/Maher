/** Works out what Kael is known for from the story flags. The deeds themselves are listed in data/reputation.ts. */
import { DEEDS, KNOWN_AFTER, type Manner } from '../data/reputation';
import type { Condition } from './Script';

export function countDeeds(allowed: (conditions: Condition[]) => boolean): Record<Manner, number> {
  const count = { mercy: 0, fear: 0, deceit: 0 }; for (const d of DEEDS) if (allowed(d.if)) count[d.manner]++; return count;
}
/** What he is known for, or null while people have not made up their minds. A tie leaves them undecided. */
export function knownFor(count: Record<Manner, number>): Manner | null {
  const [first, second] = (Object.keys(count) as Manner[]).sort((a, b) => count[b] - count[a]);
  return count[first] >= KNOWN_AFTER && count[first] > count[second] ? first : null;
}
