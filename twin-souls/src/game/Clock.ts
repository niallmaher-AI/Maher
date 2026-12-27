/**
 * Game time. Everything that waits ("lunge, then 0.3 seconds later show the damage") waits on this clock rather than on
 * setTimeout, so pausing the game pauses the sequence, and automated tests can run the game faster than real time.
 */
interface Waiter { at: number; resolve: () => void }
interface Tween { start: number; seconds: number; step: (k: number) => void; resolve: () => void }

export class Clock {
  now = 0;
  private waiters: Waiter[] = [];
  private tweens: Tween[] = [];

  wait(seconds: number): Promise<void> {
    return new Promise((resolve) => this.waiters.push({ at: this.now + seconds, resolve }));
  }
  /** Calls step(0..1) every frame for the given time, easing in and out. */
  tween(seconds: number, step: (k: number) => void): Promise<void> {
    return new Promise((resolve) => this.tweens.push({ start: this.now, seconds, step, resolve }));
  }
  advance(dt: number): void {
    this.now += dt;
    const due = this.waiters.filter((w) => w.at <= this.now);
    if (due.length) { this.waiters = this.waiters.filter((w) => w.at > this.now); due.forEach((w) => w.resolve()); }
    for (const t of [...this.tweens]) {
      const k = Math.min(1, (this.now - t.start) / t.seconds);
      t.step(k * k * (3 - 2 * k));
      if (k >= 1) { this.tweens.splice(this.tweens.indexOf(t), 1); t.resolve(); }
    }
  }
  /** Is nobody waiting for anything? */
  get idle(): boolean { return !this.waiters.length && !this.tweens.length; }
  /** Drops everything pending, for example when a save is loaded in the middle of a sequence. */
  clear(): void { this.waiters = []; this.tweens = []; }
}
