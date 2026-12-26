/** The visible half of data/finds.ts: small landmarks and hiding places. PLACEHOLDER models, like the other props. */
import type { TransformNode, Scene } from '@babylonjs/core';
import type { Atmosphere } from './Atmosphere';
import { Builder } from './Builder';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { randomFrom } from './Noise';
import { bed, chest } from './Props';

export function buildFinds(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, surface: TransformNode, below: TransformNode): void {
  const b = new Builder(scene, materials, collision, atmosphere, surface); b.random = randomFrom(61);

  chest(b, 27.05, 0.06, -3.4, Math.PI / 2);                                        // The smith's strongbox
  b.box('cloth', 22, 0.06, -6.4, 0.9, 0.07, 0.7, { tint: [0.16, 0.12, 0.09], rough: 0.05 }); // Bramble's blanket
  b.box('metal', -57.4, 0.06, -3, 0.34, 0.16, 0.24, { ry: 0.4, tint: [0.3, 0.33, 0.36] });   // The tin box
  b.box('masonry', -11, 0.05, -58, 0.62, 0.07, 0.5, { ry: 0.2, rz: 0.06, tint: 0.55 });      // The loose hearthstone
  b.ball('charred', 47.8, 1.02, -8.22, 0.34, 0.62, 0.3);                                     // The hollow in the dead tree
  b.box('leather', 55.6, 0.06, 20, 0.42, 0.2, 0.3, { ry: 0.7, tint: [0.17, 0.09, 0.05] });   // The soldier's satchel
  b.rock('dirt', 30.4, 0.02, 65, 0.9, 0.16, 0.7, { tint: 0.36 });                            // Turned earth
  bed(b, -48.2, -1.4, 0.9);
  b.finish('finds', true);

  // The mill race: a dry stone channel and the gate Kael held open.
  b.setFrame(61, 0, -15.6);
  for (const s of [-1, 1]) for (let i = 0; i < 7; i++) b.box('masonry', -5.2 + i * 1.7, -0.1, s * 1.0, 1.66, 0.62 + b.random() * 0.14, 0.42, { tint: b.between(0.6, 0.85), rough: 0.05, ground: 0.4 });
  for (const s of [-1, 1]) b.blocker(-0.1, 0, s * 1.0, 11.8, 0.62, 0.42);
  b.box('dirt', 0, 0, 0, 11.8, 0.04, 1.6, { tint: 0.3, rough: 0.02 });
  for (const s of [-1, 1]) b.solid('wood', 0, 0, s * 1.0, 0.24, 2.3, 0.24, { tint: 0.5 });
  b.beam('wood', [0, 2.2, -1.25], [0, 2.2, 1.25], 0.2, { tint: 0.5 }); b.box('planks', 0, 0.75, 0, 0.09, 1.3, 1.75, { tint: 0.55 }); b.blocker(0, 0.75, 0, 0.2, 1.3, 1.75);
  for (let i = 0; i < 16; i++) b.ball('charred', -4.6 + i * 0.6, 0.42 + b.random() * 0.12, 1.225, 0.1, 0.12, 0.012); // Sooty hands
  b.finish('mill-race', true);

  // The shepherds' shrine.
  b.setFrame(-66.2, 0, 13, Math.PI / 2);
  b.solid('ancient', 0, -0.1, 0, 0.95, 0.75, 0.7, { tint: 0.9, rough: 0.04, ground: 0.4 });
  b.lathe('masonry', 0, 0.62, 0, [[0.26, 0], [0.24, 0.35], [0.17, 0.62], [0.2, 0.78], [0.08, 0.92]], 1, 0.8, { tint: 0.95 }); b.ball('masonry', 0, 1.64, 0.02, 0.24, 0.29, 0.25, { tint: 0.95 }); b.ball('masonry', 0.03, 1.2, 0.17, 0.32, 0.18, 0.2, { tint: 1 });
  for (const s of [-1, 1]) b.box('masonry', s * 0.62, -0.1, -0.2, 0.2, 2.3, 0.3, { tint: 0.7, rough: 0.05, ground: 0.4 }); b.box('masonry', 0, 2.15, -0.15, 1.7, 0.18, 0.75, { tint: 0.7, rz: 0.03, rough: 0.04 });
  b.flame(0.33, 0.65, 0.2, 0.1, false); b.flame(-0.36, 0.65, 0.18, 0.08, false);
  b.finish('shrine', true);

  const u = new Builder(scene, materials, collision, atmosphere, below);
  u.box('masonry', -34.95, -5.9, 44.7, 0.3, 0.3, 0.42, { tint: 1.2, rx: 0.08 });
  u.finish('finds-below', false);
}
