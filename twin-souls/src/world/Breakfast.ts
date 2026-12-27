/**
 * What there is in Harrowmere on the morning after the end of the story: a long table in the square, made of nine that do not match,
 * and a loaf at every place. It is there only then, so nobody can walk into it on any other day.
 */
import { TransformNode, type Scene } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import { Builder } from './Builder';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { randomFrom } from './Noise';

/** Nine tables, end to end from west to east, and the middle of them. */
export const TABLE_AT = { x: 0, z: 8.6, length: 9.9 };

export class Breakfast {
  private readonly root: TransformNode;
  private readonly bounds: ReturnType<Builder['blocker']>;
  constructor(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, parent: TransformNode) {
    this.root = new TransformNode('breakfast', scene); this.root.parent = parent; const b = new Builder(scene, materials, collision, atmosphere, this.root), { x, z, length } = TABLE_AT; b.random = randomFrom(60);
    for (let i = 0; i < 9; i++) {
      const at = x - length / 2 + (i + 0.5) * 1.1, high = 0.7 + (i % 3) * 0.03, tint = 0.45 + ((i * 5) % 4) * 0.12; b.box('planks', at, high, z, 1.08, 0.06, 0.95 + (i % 2) * 0.1, { tint });
      for (const [dx, dz] of [[-0.42, -0.36], [0.42, -0.36], [-0.42, 0.36], [0.42, 0.36]]) b.box('wood', at + dx, 0, z + dz, 0.07, high, 0.07, { tint });
      for (const s of [-1, 1]) { b.cylinder('plaster', at, high + 0.06, z + s * 0.3, 0.22, 0.02, { tint: 1.1 }); b.ball('leather', at + 0.02, high + 0.13, z + s * 0.3, 0.19, 0.11, 0.13, { tint: [1.25, 0.78, 0.4] }); b.box('wood', at, 0.4, z + s * 0.95, 1.02, 0.05, 0.28, { tint }); b.box('wood', at, 0, z + s * 0.95, 0.07, 0.4, 0.22, { tint }); }
      if (i % 3 === 1) { b.cylinder('metal', at + 0.35, high + 0.06, z, 0.17, 0.24, { tint: 0.4 }); b.cylinder('plaster', at - 0.3, high + 0.06, z, 0.08, 0.1, { tint: 1.2 }); }
    }
    // One place too many at the east end, with a flower in the cup.
    const end = x + length / 2 + 0.05; b.cylinder('plaster', end - 0.25, 0.79, z, 0.22, 0.02, { tint: 1.2 }); b.cylinder('plaster', end - 0.25, 0.79, z + 0.24, 0.08, 0.1, { tint: 1.2 }); b.beam('moss', [end - 0.25, 0.86, z + 0.24], [end - 0.2, 1.08, z + 0.26], 0.012, { tint: 0.7 }); b.ball('cloth', end - 0.2, 1.1, z + 0.26, 0.07, 0.05, 0.07, { tint: [1.4, 1.1, 0.3] });
    b.finish('breakfast', true); this.bounds = b.blocker(x, 0, z, length + 0.1, 0.85, 1.1); this.show(false);
  }
  show(laid: boolean): void {
    this.root.setEnabled(laid); this.bounds.enabled = laid;
  }
}
