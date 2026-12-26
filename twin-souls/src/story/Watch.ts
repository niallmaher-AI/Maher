/**
 * Who notices Kael, and when he counts as having slipped past. Only arithmetic: no 3D, so every rule can be tested.
 * Night and weather are for atmosphere only (Niall's decision, 26 December 2026), so they are deliberately not asked about here.
 */
import { SNEAK } from '../data/balance';
import { angleBetween } from '../player/angles';

/** What a guard can tell about Kael. `clear` means that no wall is in the way. */
export interface Sight { distance: number; /** The way from the guard to Kael, and the way the guard faces, in radians. */ bearing: number; facing: number; clear: boolean; sneaking: boolean; alert: boolean }

/** How fast suspicion rises, per second. Infinity means that he is seen at once, and 0 that he is not noticed at all. */
export function notice(s: Sight): number {
  if (!s.clear) return 0;
  if (s.alert) return s.distance < SNEAK.chase ? Infinity : 0;
  if (!s.sneaking) return s.distance < SNEAK.walking ? Infinity : 0;
  if (s.distance < SNEAK.touching) return Infinity;
  const ahead = Math.abs(angleBetween(s.facing, s.bearing)) < SNEAK.viewHalfAngle;
  if (!ahead || s.distance > SNEAK.view) return 0;
  // Far away there is time to step back out of sight. Close by there is hardly any.
  return 1 / (SNEAK.quickest + (SNEAK.slowest - SNEAK.quickest) * (s.distance / SNEAK.view));
}

/** Suspicion runs from 0 to 1, and fades when there is nothing to see. */
export const suspect = (now: number, rate: number, dt: number): number => Math.max(0, Math.min(1, now + (rate > 0 ? Math.min(1, rate * dt) : -SNEAK.forget * dt)));

export interface Slip { /** Which side of the guards Kael came from. */ from: number }
/**
 * Follows an attempt to get past. It begins once Kael sneaks inside the distance at which he would have been seen on foot,
 * and succeeds when he is out of reach on a different side. Turning back does not count.
 */
export function slip(now: Slip | null, distance: number, bearing: number, sneaking: boolean): { slip: Slip | null; past: boolean } {
  if (!now) return { slip: sneaking && distance < SNEAK.walking ? { from: bearing } : null, past: false };
  if (distance > SNEAK.walking + 1 && Math.abs(angleBetween(now.from, bearing)) > SNEAK.pastAngle) return { slip: null, past: true };
  return { slip: distance > SNEAK.lost ? null : now, past: false };
}
