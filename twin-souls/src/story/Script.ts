/**
 * A tiny language for story data. Dialogue and world objects describe WHAT should happen with these plain objects;
 * ConsequenceManager knows HOW. That is why most new story content needs no new code.
 */
import type { Manner } from '../data/reputation';

export type Condition =
  /** The flag is set, and if `is` is given, it holds that word. */
  | { flag: string; is?: string }
  | { notFlag: string }
  | { item: string; count?: number }
  /** Kael carries at least this much gold. */
  | { gold: number }
  /** What people say about Kael. See data/reputation.ts. */
  | { known: Manner }
  | { notKnown: Manner };

export type Effect =
  | { set: string; to?: boolean | number | string }
  | { add: string; by: number }
  | { give: string; count?: number }
  | { take: string; count?: number }
  /** A negative amount is spent. */
  | { gold: number }
  | { heal: number }
  | { xp: number }
  | { decision: string; text: string }
  | { say: string }
  /** Runs a named piece of code in StoryManager, for things data cannot express. */
  | { run: string };
