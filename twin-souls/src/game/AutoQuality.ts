/**
 * Automatic graphics quality: watches how fast the pictures come, and gives up or takes back a little quality.
 *
 * It is only arithmetic, with no 3D in it, so that the tests can try it with pretend computers. Game.ts feeds it the time
 * that each picture took, and hands the answer to Atmosphere.ts.
 */
import type { Picture } from '../world/Atmosphere';

/**
 * From the best picture to the quickest. The sharpness goes first, because it is the hardest thing to notice while moving;
 * then the shadows; then the detail of people in the distance. Only then do whole effects go.
 */
export const STEPS: readonly Picture[] = [
  { base: 'high', sharp: 1, shadows: 'full', crowd: 1 },
  { base: 'high', sharp: 0.87, shadows: 'full', crowd: 1 },
  { base: 'high', sharp: 0.75, shadows: 'full', crowd: 1 },
  { base: 'high', sharp: 0.75, shadows: 'light', crowd: 1 },
  { base: 'high', sharp: 0.75, shadows: 'light', crowd: 0.6 },
  { base: 'medium', sharp: 1, shadows: 'light', crowd: 0.6 },
  { base: 'medium', sharp: 0.8, shadows: 'light', crowd: 0.45 },
  { base: 'low', sharp: 1, shadows: 'none', crowd: 0.45 },
];
export const LAST_STEP = STEPS.length - 1;

/** Pictures in a second: below SLOW something has to go, below POOR at once, and above SMOOTH something may come back. */
const SLOW = 50, POOR = 30, SMOOTH = 57;
/** Seconds: how long each measurement lasts, how long to let a change settle, and how long things must go well before trying more. */
const WINDOW = 3, SETTLE = 1.5, PATIENCE = 40, LONGEST = 900;

export class AutoQuality {
  private time = 0;
  private frames = 0;
  private settling = SETTLE;
  private slow = 0;
  private smoothFor = 0;
  /** How long to wait before the next try at something better. It doubles whenever a try fails. */
  private patience = PATIENCE;
  /** Set while a better picture is on trial. */
  private trial = false;
  /** Where the present run of steps down began, and how fast it was there. */
  private from: { step: number; speed: number } | null = null;
  /** True once giving up quality has been shown not to help: the browser or the screen is holding the speed down. */
  private capped = false;

  constructor(public step = 0) { this.step = Math.max(0, Math.min(LAST_STEP, Math.round(step) || 0)); }

  /** Hears how long one picture took, in seconds. Returns true when `step` has changed. */
  frame(seconds: number): boolean {
    if (seconds > 0.5 || seconds <= 0) return false; // The page was hidden, or something was loading.
    if (this.settling > 0) { this.settling -= seconds; return false; }
    this.time += seconds; this.frames++; if (this.time < WINDOW) return false;
    const speed = this.frames / this.time; this.time = this.frames = 0; return this.judge(speed);
  }

  private judge(speed: number): boolean {
    if (this.capped) { this.smoothFor += WINDOW; if (this.smoothFor > LONGEST) { this.capped = false; this.smoothFor = 0; } return false; }
    if (speed < SLOW) {
      this.smoothFor = 0; this.slow += speed < POOR ? 2 : 1; if (this.slow < 2 && !this.trial) return false;
      if (this.trial) { this.patience = Math.min(LONGEST, this.patience * 2); this.trial = false; }
      this.from ??= { step: this.step, speed };
      // Three steps with nothing to show for them: the picture is not what is slow, so give it back.
      const { from } = this; if ((this.step - from.step >= 3 || this.step === LAST_STEP) && speed < from.speed * 1.1) { this.capped = true; this.from = null; return this.go(from.step); }
      return this.step < LAST_STEP && this.go(this.step + 1);
    }
    this.slow = 0; this.from = null; this.smoothFor = speed > SMOOTH ? this.smoothFor + WINDOW : 0;
    if (this.trial && this.smoothFor >= 15) this.trial = false; // It has held.
    if (this.smoothFor < this.patience || !this.step) return false;
    this.trial = true; return this.go(this.step - 1);
  }
  private go(step: number): boolean { const changed = step !== this.step; this.step = step; this.slow = this.smoothFor = 0; this.settling = SETTLE; return changed; }
}
