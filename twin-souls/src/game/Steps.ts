/** Remembers the last places where Kael walked freely, so that a player who is caught in a corner can be put back there. */
export interface Spot { x: number; y: number; z: number }

/** One place for every so many metres, and so many of them. */
const APART = 2, KEEP = 12;
/** Too near to where he is now to be a way out, in metres. */
export const TOO_NEAR = 3;

/** Opposite keys that have been down together for so long were probably never reported as let go, in seconds. */
const AGAINST = 2.5;
/** Somebody who has tried for so long to walk, in at least three of the four directions, and has got nowhere, is caught. */
const TRYING = 5;

export class Steps {
  private readonly list: Spot[] = [];
  private against = 0;
  private tried = 0;
  private ways = new Set<number>();
  private anchor: Spot | null = null;
  clear(): void { this.list.length = 0; this.against = this.tried = 0; this.ways.clear(); this.anchor = null; }

  /**
   * Call each frame while Kael walks about, with the keys that are down and the way the camera looks. Says `keys` when opposite
   * keys have stopped him for too long, and `caught` when he cannot get away from where he is, whichever way is tried.
   */
  trying(dt: number, keys: { forward: boolean; back: boolean; left: boolean; right: boolean }, yaw: number, p: Spot): 'keys' | 'caught' | null {
    const ahead = Number(keys.forward) - Number(keys.back), side = Number(keys.right) - Number(keys.left);
    this.against = (keys.forward && keys.back) || (keys.left && keys.right) ? this.against + dt : 0; if (this.against > AGAINST) { this.against = 0; return 'keys'; }
    if (!this.anchor || Math.hypot(p.x - this.anchor.x, p.y - this.anchor.y, p.z - this.anchor.z) > 0.6) { this.anchor = { x: p.x, y: p.y, z: p.z }; this.tried = 0; this.ways.clear(); }
    if (!ahead && !side) return null;
    this.tried += dt; this.ways.add(((Math.round((yaw + Math.atan2(side, ahead)) / (Math.PI / 2)) % 4) + 4) % 4);
    if (this.tried < TRYING || this.ways.size < 3) return null; this.tried = 0; this.ways.clear(); return 'caught';
  }

  /** Call each frame while Kael walks about. */
  walked(p: Spot & { grounded: boolean }): void {
    const last = this.list.at(-1); if (!p.grounded || (last && Math.hypot(p.x - last.x, p.z - last.z) < APART && Math.abs(p.y - last.y) < APART)) return;
    this.list.push({ x: p.x, y: p.y, z: p.z }); if (this.list.length > KEEP) this.list.shift();
  }
  /** The newest place that is not here and that `free` allows, or null. The ones after it are forgotten, so that asking again goes further back. */
  last(p: Spot, free: (s: Spot) => boolean): Spot | null {
    while (this.list.length) { const s = this.list.pop()!; if (Math.hypot(p.x - s.x, p.z - s.z) >= TOO_NEAR && free(s)) return s; }
    return null;
  }
}
