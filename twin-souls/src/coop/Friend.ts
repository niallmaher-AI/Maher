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
  update(now: number): void {
    const list = this.past, when = now - DELAY; if (!list.length) return;
    while (list.length > 2 && list[1].at <= when) list.shift();
    const a = list[0], b = list[1] ?? a, k = b.at > a.at ? Math.max(0, Math.min(1, (when - a.at) / (b.at - a.at))) : 1, mix = (m: number, n: number) => m + (n - m) * k, m = this.actor.model;
    this.actor.place(mix(a.p.x, b.p.x), mix(a.p.y, b.p.y), mix(a.p.z, b.p.z), a.p.yaw + angleBetween(a.p.yaw, b.p.yaw) * k);
    m.speed = mix(a.p.speed, b.p.speed); m.climbing = !!b.p.climbing; m.sneaking = !!b.p.sneaking;
  }
}
