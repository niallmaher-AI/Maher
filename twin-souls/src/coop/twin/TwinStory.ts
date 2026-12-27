/**
 * The director, for two. Only one browser moves people and decides whom they have noticed. Whatever a player or the story
 * sets off becomes a deed (see TwinGame.ts), so that it happens on both sides, once, and in the same order.
 */
import type { TriggerDef } from '../../data/interactions';
import type { PlayerController } from '../../player/PlayerController';
import { StoryManager, type Offer, type Patrol } from '../../story/StoryManager';
import { NAMES } from './link';
import { gateOf } from './Together';
import type { TwinGame } from './TwinGame';

export class TwinStory extends StoryManager {
  private get twin(): TwinGame { return this.game as TwinGame; }

  protected override setOff(t: TriggerDef): void { if (this.twin.resting) this.twin.propose(`t:${t.id}`); else super.setOff(t); }
  override run(action: string): void { if (this.twin.resting) this.twin.propose(`run:${action}`); else super.run(action); }
  protected override meet(patrol: Patrol): void { this.twin.propose(`q:${patrol.def.id}`); }

  /** They go for whichever of the two is nearer, or for whoever walks into an ambush. */
  protected override prey(patrol: Patrol): PlayerController {
    const [a, b] = this.twin.walkers; const area = patrol.def.ambush?.area, inside = (p: PlayerController) => !!area && Math.abs(p.y - patrol.def.y) < 1 && p.x > area.minX && p.x < area.maxX && p.z > area.minZ && p.z < area.maxZ;
    if (area) return inside(b) && !inside(a) ? b : a;
    const far = (p: PlayerController) => patrol.actors[0].distanceTo(p.x, p.z) + (Math.abs(p.y - patrol.def.y) > 3 ? 200 : 0); return far(b) < far(a) ? b : a;
  }
  protected override movePatrols(dt: number): void { if (this.twin.leads) super.movePatrols(dt); }
  protected override moveCompanion(dt: number): void { if (this.twin.leads) super.moveCompanion(dt); }
  protected override follow(...a: Parameters<StoryManager['follow']>): void { if (this.twin.leads) super.follow(...a); }

  /** Says beforehand if this is something for the other hero. */
  override nearest(): Offer | null { const o = super.nearest(), only = o ? gateOf(this.game, o.key)?.only : undefined; return o && only !== undefined && only !== this.twin.slot ? { ...o, prompt: `${o.prompt} (only ${NAMES[only]} can)` } : o; }

  // --- Carrying out a deed ------------------------------------------------------

  trigger(id: string): boolean { const t = this.triggers.find((x) => x.id === id); if (!t || !this.waiting(t)) return false; super.setOff(t); return true; }
  offered(key: string): Offer | null { return this.offers().find((o) => o.key === key) ?? null; }
  patrol(id: string): Patrol | undefined { return this.patrols.find((p) => p.def.id === id); }
  confront(patrol: Patrol): void { void this.fightPatrol(patrol); }
  /** Somebody at the side of somebody else, but not in a wall. */
  atSide(who: PlayerController, of: PlayerController, side: 1 | -1): void {
    const c = this.game.world.collision, right = 1.35 * side, sin = Math.sin(of.yaw), cos = Math.cos(of.yaw);
    for (const [r, back] of [[right, 0.25], [-right, 0.25], [right * 0.6, 1.2], [0, 1.5], [0.05, 0]]) {
      const x = of.x + cos * r - sin * back, z = of.z - sin * r - cos * back, y = c.groundAt(x, z, of.y, 0.5);
      if (!c.push(x, z, of.y, 0.34).hit && Math.abs(y - of.y) < 0.6) { who.place(x, y, z, of.yaw); return; }
    }
    who.place(of.x, of.y, of.z, of.yaw);
  }
}
