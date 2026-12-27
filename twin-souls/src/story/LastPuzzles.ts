/**
 * The rules of the two puzzles below the door: whose name is whose, and what two children did on their last evening. There is
 * nothing here about 3D, so the tests can try every state. Each has a start, a check for the answer, and a next step for the hints.
 */
import { clamp } from '../world/Noise';

// --- The four who have forgotten what they are called ------------------------------------------

export type Name = 'osric' | 'elfled' | 'godwin' | 'bertha';
export const NAMES: Name[] = ['osric', 'elfled', 'godwin', 'bertha'];
/** Whose name is whose, in the order of NAMELESS in LastShape.ts. */
export const RIGHT_NAMES: Name[] = ['godwin', 'bertha', 'osric', 'elfled'];
export type Called = (Name | null)[];
/** What each of them has been called so far. It is saved in four flags, ln_called_0 to ln_called_3. */
export const readCalled = (flags: Record<string, unknown>): Called => RIGHT_NAMES.map((_, i) => { const n = flags[`ln_called_${i}`]; return NAMES.includes(n as Name) ? (n as Name) : null; });
export const howMany = (c: Called): number => c.filter((n, i) => n === RIGHT_NAMES[i]).length;
export const allCalled = (c: Called): boolean => c.every((n) => n !== null);
/** The next one to speak to, and what to call them. */
export const nextName = (c: Called): { who: number; name: Name } | null => { const who = c.findIndex((n, i) => n !== RIGHT_NAMES[i]); return who < 0 ? null : { who, name: RIGHT_NAMES[who] }; };

// --- The last evening ------------------------------------------------------------------------------

export type Bedtime = 'candle' | 'book' | 'basin' | 'milk' | 'boots';
export const BEDTIME: Bedtime[] = ['candle', 'book', 'basin', 'milk', 'boots'];
/** What is scratched on the underside of the bed. On every other evening it went differently, and that is on the sampler. */
export const EVENING_RULES: { text: string; ok: (o: Bedtime[]) => boolean }[] = [
  { text: 'We put the candle out FIRST so that Nan would think that we were asleep.', ok: (o) => o[0] === 'candle' },
  { text: 'Boots LAST. You do not put your boots on in bed.', ok: (o) => o[4] === 'boots' },
  { text: 'Moth drank her milk the very minute that she had washed, as she will not touch a cup with ink on her hands.', ok: (o) => o.indexOf('milk') - o.indexOf('basin') === 1 },
  { text: 'We had the story before the milk. You cannot listen properly when you have finished your milk.', ok: (o) => o.indexOf('book') < o.indexOf('milk') },
];
export const everyEvening = (left: Bedtime[] = BEDTIME): Bedtime[][] => (left.length ? left.flatMap((x) => everyEvening(left.filter((y) => y !== x)).map((r) => [x, ...r])) : [[]]);
export const LAST_EVENING: Bedtime[] = everyEvening().find((o) => EVENING_RULES.every((r) => r.ok(o)))!;
/** Reads what has been done so far. Anything that is not a beginning of the right order counts as nothing. */
export function readEvening(saved: unknown): Bedtime[] { const done = String(saved ?? '').split(',').filter(Boolean) as Bedtime[]; return done.length <= 5 && done.every((x, i) => x === LAST_EVENING[i]) ? done : []; }
/** Does the next thing. The wrong one begins the evening again. */
export function doNext(done: Bedtime[], what: Bedtime): Bedtime[] { return LAST_EVENING[done.length] === what ? [...done, what] : []; }

// --- The lamps ----------------------------------------------------------------------------------------

/** How many of the sixteen lamps must be burning before the First King can believe that he may go. */
export const LAMPS_NEEDED = 10;
/** How many of Kael's friends can take somebody by the hand in the last fight. More lamps, more hands. */
export const helpers = (lamps: number): number => clamp(3 + Math.floor(lamps / 4), 3, 7);
