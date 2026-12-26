/**
 * Things added to a finished character model from outside: a spear in the hand, and the colour of the cloak Kael is wearing.
 * They only need the model to have a joint called "handR" and a mesh called "cloak".
 */
import { Mesh, TransformNode, VertexBuffer, type Scene } from '@babylonjs/core';
import { LOOKS } from './Appearance';
import type { Materials } from '../world/Materials';
import { MeshBatch } from '../world/MeshBatch';
import type { CharacterModel } from './CharacterModel';

/** Puts a spear in the right hand. Carried upright, and lowered towards the enemy when on guard. */
export function giveSpear(model: CharacterModel, scene: Scene, materials: Materials): CharacterModel {
  const hand = model.root.getDescendants(false).find((n) => n.name.endsWith(':handR')) as TransformNode | undefined;
  if (!hand) return model;
  const spear = new TransformNode('spear', scene), b = new MeshBatch(); spear.parent = hand; spear.position.set(0, -0.07, 0.015);
  b.beam('wood', [0, 0, -0.72], [0, 0, 1.15], 0.032, { tint: 0.45 }); b.beam('metal', [0, 0, 1.12], [0, 0, 1.3], 0.014, { tint: 0.55 }, 0.07); b.beam('metal', [0, 0, 1.28], [0, 0, 1.44], 0.01, { tint: 0.6 }, 0.035); b.beam('cloth', [0, 0, 1.02], [0, 0, 1.12], 0.05, { tint: [0.1, 0.03, 0.03] });
  b.build('spear', scene, materials, spear, false);
  const UPRIGHT = -1.35, LEVEL = 1.1, update = model.update.bind(model); spear.rotation.x = UPRIGHT;
  model.update = (dt) => { update(dt); spear.rotation.x += ((model.guard ? LEVEL : UPRIGHT) - spear.rotation.x) * Math.min(1, dt * 10); };
  return model;
}

const CLOAKS: Record<string, [number, number, number]> = { white_cloak: [0.62, 0.66, 0.72], ranger_cloak: [0.17, 0.19, 0.18], shepherd_cloak: [0.24, 0.19, 0.12] };
/** Colours Kael's cloak to match the one he has equipped. Without one he wears his own old travelling cloak. */
export class CloakColour {
  private worn = '';
  private plain: Float32Array | null = null;
  constructor(private readonly model: CharacterModel) {}
  show(item: string | undefined): void {
    if ((item ?? '') === this.worn) return;
    const mesh = this.model.root.getChildMeshes(false).find((m) => m.name === 'cloak') as Mesh | undefined; if (!mesh) return;
    this.worn = item ?? ''; this.plain ??= Float32Array.from(mesh.getVerticesData(VertexBuffer.ColorKind)!);
    const from = LOOKS.kael.cloak!, to = CLOAKS[this.worn] ?? from;
    mesh.setVerticesData(VertexBuffer.ColorKind, this.plain.map((v, i) => i % 4 === 3 ? v : v / from[i % 4] * to[i % 4]));
  }
}
