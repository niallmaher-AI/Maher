/**
 * What happens when something in the game goes wrong. A fault must never freeze the picture, leave the player unable to move,
 * or cost more than the last few moments of play. So every fault is caught, written down for whoever mends the game, and, if
 * the game cannot simply carry on, answered by going back to the last save.
 *
 * This file only counts and decides. Game.ts does what it says. Nothing here needs a browser, so all of it is unit-tested.
 */

/** So many bad pictures one after another mean that it will not mend itself. At 60 a second this is a third of a second. */
export const BAD_FRAMES = 20;
/** Going back this often within `SOON` seconds means that going back does not help. */
const TOO_OFTEN = 3, SOON = 120;
/** A scene that waits for nothing at all, for this many seconds, has been forgotten. */
export const FORGOTTEN = 5;
const MOST_REPORTS = 12;

export class Trouble {
  private bad = 0;
  private quiet = 0;
  private readonly back: number[] = [];
  private readonly seen = new Set<string>();

  /** A picture that failed. True once the game should go back to the last save. */
  badFrame(): boolean { this.bad++; if (this.bad < BAD_FRAMES) return false; this.bad = 0; return true; }
  goodFrame(): void { this.bad = 0; }

  /** Called each frame of a scene or a fight. `idle` means that nothing is waited for: no answer, no clock, no page. True once it has lasted too long. */
  forgotten(idle: boolean, seconds: number): boolean { this.quiet = idle ? this.quiet + seconds : 0; if (this.quiet < FORGOTTEN) return false; this.quiet = 0; return true; }

  /** The game is about to go back to the last save, at this time in seconds. False if that has been tried too often. */
  mayGoBack(now: number): boolean {
    while (this.back.length && now - this.back[0] > SOON) this.back.shift();
    if (this.back.length >= TOO_OFTEN) { this.back.length = 0; return false; }
    this.back.push(now); return true;
  }

  /** The words for a report, or null if this fault has been written down already or there are too many. */
  report(what: string, error: unknown): string | null {
    const text = `The game noticed a fault by itself, ${what}. ${describe(error)}`; if (this.seen.has(text) || this.seen.size >= MOST_REPORTS) return null;
    this.seen.add(text); return text;
  }
}

/** An error in one line, with the first few places in the code that led to it. */
export function describe(error: unknown): string {
  if (!(error instanceof Error)) return String(error);
  const at = (error.stack ?? '').split('\n').filter((l) => /:\d+:\d+/.test(l)).slice(0, 4).map((l) => l.trim().replace(/^at /, '').replace(/https?:\/\/[^/]+\//g, ''));
  return `${error.name}: ${error.message}${at.length ? ` (${at.join(' < ')})` : ''}`;
}

/** How long ago a save was made, in words. */
export function ago(at: number, now = Date.now()): string { const n = Math.round((now - at) / 60000); return n < 1 ? 'less than a minute ago' : n === 1 ? 'a minute ago' : n < 90 ? `${n} minutes ago` : n < 36 * 60 ? `${Math.round(n / 60)} hours ago` : `${Math.round(n / 1440)} days ago`; }
