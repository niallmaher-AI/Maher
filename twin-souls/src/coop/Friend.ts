/**
 * The other player, as seen here. Positions arrive about twenty times a second and never quite evenly. Showing each as it
 * comes would look like stuttering, so the friend is always shown a tenth of a second in the past, gliding between the two
 * positions on either side of that moment. This is called interpolation, and most online games do it.
 */
import { angleBetween } from '../player/angles';
import type { Actor } from '../world/Actor';
import type { Pose } from './Messages';

const DELAY = 0.1;
export class Friend {
  private readonly past: { at: number; p: Pose }[] = [];
  constructor(readonly actor: Actor) {}
  hear(p: Pose, now: number): void {
    if (![p.x, p.y, p.z, p.yaw, p.speed].every(Number.isFinite)) return;
    const last = this.past.at(-1); if (last && Math.hypot(last.p.x - p.x, last.p.z - p.z) > 6) this.past.length = 0; // Moved by the game, not on foot.
    this.past.push({ at: now, p }); if (this.past.length > 30) this.past.shift();
  }
  forget(): void { this.past.length = 0; }
  /** Where they are to be shown now. */
  at(now: number): Pose | null {
    const list = this.past, when = now - DELAY; if (!list.length) return null;
    while (list.length > 2 && list[1].at <= when) list.shift();
    const a = list[0], b = list[1] ?? a, k = b.at > a.at ? Math.max(0, Math.min(1, (when - a.at) / (b.at - a.at))) : 1, mix = (m: number, n: number) => m + (n - m) * k;
    return { x: mix(a.p.x, b.p.x), y: mix(a.p.y, b.p.y), z: mix(a.p.z, b.p.z), yaw: a.p.yaw + angleBetween(a.p.yaw, b.p.yaw) * k, speed: mix(a.p.speed, b.p.speed), climbing: b.p.climbing, sneaking: b.p.sneaking };
  }
  update(now: number): void {
    const p = this.at(now), m = this.actor.model; if (!p) return;
    this.actor.place(p.x, p.y, p.z, p.yaw); m.speed = p.speed; m.climbing = !!p.climbing; m.sneaking = !!p.sneaking;
  }
}
