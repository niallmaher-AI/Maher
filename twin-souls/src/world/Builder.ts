/**
 * Builder places visible shapes and their collision together, in the local space of whatever is being built.
 * Writing "a wall 2 m left of the door" once, then rotating the whole house, is far easier than working in world coordinates.
 */
import type { Mesh, Scene, TransformNode } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import type { Box, CollisionWorld } from './CollisionWorld';
import type { MaterialKey, Materials } from './Materials';
import { MeshBatch, type ShapeOptions } from './MeshBatch';
import { randomFrom } from './Noise';

export class Builder extends MeshBatch {
  private fx = 0; private fy = 0; private fz = 0; private fr = 0;
  random = randomFrom(1);

  constructor(readonly scene: Scene, readonly materials: Materials, readonly collision: CollisionWorld, readonly atmosphere: Atmosphere, readonly parent: TransformNode) { super(); }

  override setFrame(x: number, y: number, z: number, rotation = 0): void {
    super.setFrame(x, y, z, rotation);
    this.fx = x; this.fy = y; this.fz = z; this.fr = rotation;
  }
  /** Local position to world position. */
  world(x: number, z: number): { x: number; z: number } {
    const c = Math.cos(this.fr), s = Math.sin(this.fr);
    return { x: this.fx + x * c + z * s, z: this.fz - x * s + z * c };
  }
  get rotation(): number { return this.fr; }

  /** Invisible collision only. */
  blocker(x: number, y: number, z: number, sx: number, sy: number, sz: number, ry = 0, cameraOnly = false): Box {
    const w = this.world(x, z);
    return this.collision.addBox(w.x, w.z, sx, sz, this.fr + ry, this.fy + y, this.fy + y + sy, cameraOnly);
  }
  /** A visible box that people cannot walk through. */
  solid(material: MaterialKey, x: number, y: number, z: number, sx: number, sy: number, sz: number, o: ShapeOptions = {}): Box {
    this.box(material, x, y, z, sx, sy, sz, o);
    return this.blocker(x, y, z, sx, sy, sz, o.ry ?? 0);
  }
  flame(x: number, y: number, z: number, size: number, lit = true) {
    const w = this.world(x, z);
    return this.atmosphere.addFlame(w.x, this.fy + y, w.z, size, this.parent, lit);
  }
  between(a: number, b: number): number { return a + (b - a) * this.random(); }

  /** Joins everything placed so far into meshes. Call once per building, so that buildings out of view can be skipped. */
  finish(name: string, shadows: boolean): Mesh[] {
    const meshes = this.build(name, this.scene, this.materials, this.parent);
    if (shadows) this.atmosphere.castShadow(meshes);
    return meshes;
  }
}
