/**
 * A tiny language for story data. Dialogue and world objects describe WHAT should happen with these plain objects;
 * ConsequenceManager knows HOW. That is why most new story content needs no new code.
 */
import type { Manner } from '../data/reputation';

export type Condition =
  | { flag: string }
  | { notFlag: string }
  | { item: string; count?: number }
  /** Kael carries at least this much. To charge him, use a negative `gold` effect. */
  | { coins: number }
  /** What people say about Kael. See data/reputation.ts. */
  | { known: Manner }
  | { notKnown: Manner };

export type Effect =
  | { set: string; to?: boolean | number | string }
  | { add: string; by: number }
  | { give: string; count?: number }
  | { take: string; count?: number }
  | { gold: number }
  | { heal: number }
  | { xp: number }
  | { decision: string; text: string }
  | { say: string }
  /** Runs a named piece of code in StoryManager, for things data cannot express. */
  | { run: string };
