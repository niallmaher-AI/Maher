/**
 * A part of the world that moves when a story flag is set: the altar, the hatch, the great door, the trial barriers.
 * Loading a save simply puts each one in the position its flag asks for.
 */
import { TransformNode, Vector3, type Scene } from '@babylonjs/core';
import type { Box, Floor, Hole } from './CollisionWorld';

export class Movable {
  readonly node: TransformNode;
  /** Collision that exists only while closed. */
  readonly closed: (Box | Floor)[] = [];
  /** Collision or openings that exist only once opened. */
  readonly opened: (Box | Floor | Hole)[] = [];
  private k = 0;
  private open = false;

  constructor(scene: Scene, parent: TransformNode, readonly flag: string, private readonly offset: Vector3, private readonly seconds: number, private readonly delay = 0, private readonly hideWhenOpen = false) {
    this.node = new TransformNode(`movable:${flag}`, scene);
    this.node.parent = parent;
  }
  set(open: boolean, instantly: boolean): void {
    this.open = open;
    if (instantly) this.k = open ? 1 + this.delay / this.seconds : 0;
    for (const c of this.closed) c.enabled = !open;
    for (const c of this.opened) c.enabled = open;
    this.apply();
  }
  get moving(): boolean { return this.open && this.k < 1 + this.delay / this.seconds; }
  update(dt: number): void {
    if (!this.moving) return;
    this.k += dt / this.seconds;
    this.apply();
  }
  private apply(): void {
    const t = Math.max(0, Math.min(1, this.k - this.delay / this.seconds)), e = t * t * (3 - 2 * t);
    this.node.position.set(this.offset.x * e, this.offset.y * e, this.offset.z * e);
    this.node.setEnabled(!(this.hideWhenOpen && t >= 1));
  }
}
