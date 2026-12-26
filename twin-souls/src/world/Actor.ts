/** A person or creature in the world other than Kael: a position, a model, and simple walking. */
import type { CharacterModel } from '../player/CharacterModel';
import { angleBetween } from '../player/PlayerController';
import type { CollisionWorld } from './CollisionWorld';

export class Actor {
  constructor(readonly model: CharacterModel, public x: number, public y: number, public z: number, public yaw = 0) { this.show(); }

  /** Takes one step towards a point. Returns the distance left. */
  walk(x: number, z: number, speed: number, dt: number, collision: CollisionWorld): number {
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { this.model.speed = 0; return d; }
    const s = Math.min(d, speed * dt), p = collision.push(this.x + dx / d * s, this.z + dz / d * s, this.y, 0.32);
    this.x = p.x; this.z = p.z;
    const g = collision.groundAt(this.x, this.z, this.y, 0.6); if (g > -100) this.y += (g - this.y) * Math.min(1, dt * 14);
    this.model.speed = speed; this.face(x, z, dt);
    this.show();
    return d;
  }
  face(x: number, z: number, dt: number): void { this.yaw += angleBetween(this.yaw, Math.atan2(x - this.x, z - this.z)) * Math.min(1, dt * 7); this.show(); }
  stand(): void { this.model.speed = 0; }
  place(x: number, y: number, z: number, yaw = this.yaw): void { this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.show(); }
  distanceTo(x: number, z: number): number { return Math.hypot(this.x - x, this.z - z); }
  show(): void { this.model.root.position.set(this.x, this.y, this.z); this.model.root.rotation.y = this.yaw; }
}
