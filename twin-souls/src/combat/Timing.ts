/**
 * How well was a key press timed? This is the whole rule, with no clock, screen or keyboard in it, so it can be tested.
 * `offset` is the time of the press minus the moment the blow lands: negative is early, positive is late.
 */
import { DIFFICULTY, type Difficulty, type Grade } from '../data/balance';

export interface TimingResult { grade: Grade; /** What to show the player. */ note: 'Perfect' | 'Good' | 'Too early' | 'Too late' | '' }

export function gradePress(offset: number | null, difficulty: Difficulty): TimingResult {
  if (offset === null) return { grade: 'ordinary', note: '' };
  const d = DIFFICULTY[difficulty], away = Math.abs(offset);
  if (away <= d.perfect) return { grade: 'perfect', note: 'Perfect' };
  if (away <= d.good) return { grade: 'good', note: 'Good' };
  return { grade: 'ordinary', note: offset < 0 ? 'Too early' : 'Too late' };
}
