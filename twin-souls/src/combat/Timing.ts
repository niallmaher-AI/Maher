/**
 * How well was a key press timed? This is the whole rule, with no clock, screen or keyboard in it, so it can be tested.
 * `offset` is the time of the press minus the moment the blow lands: negative is early, positive is late.
 */
import { DIFFICULTY, TIMING_HELP, type Difficulty, type Grade, type TimingHelp } from '../data/balance';

export interface TimingResult { grade: Grade; /** What to show the player. */ note: 'Perfect' | 'Good' | 'Too early' | 'Too late' | '' }

/** Seconds allowed either side of the exact moment, with any help the player has asked for. */
export function timingWindow(difficulty: Difficulty, help: TimingHelp = 'off'): { perfect: number; good: number } {
  const { perfect, good } = DIFFICULTY[difficulty], { window } = TIMING_HELP[help];
  return { perfect: perfect * window, good: good * window };
}

export function gradePress(offset: number | null, difficulty: Difficulty, help: TimingHelp = 'off'): TimingResult {
  if (offset === null) return { grade: 'ordinary', note: '' };
  const d = timingWindow(difficulty, help), away = Math.abs(offset);
  if (away <= d.perfect) return { grade: 'perfect', note: 'Perfect' };
  if (away <= d.good) return { grade: 'good', note: 'Good' };
  return { grade: 'ordinary', note: offset < 0 ? 'Too early' : 'Too late' };
}
