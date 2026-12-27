/**
 * Changes to a finished character model from outside: a spear in the hand (which needs a joint called "handR"), and the clothes
 * Kael changes into.
 */
import { TransformNode, type Scene } from '@babylonjs/core';
import type { EquipSlot } from '../data/items';
import { ARMOUR_MODELS, LOOKS } from './Appearance';
import type { Atmosphere } from '../world/Atmosphere';
import type { Materials } from '../world/Materials';
import { MeshBatch } from '../world/MeshBatch';
import type { CharacterModel } from './CharacterModel';

/** Puts a spear in the right hand. Carried upright, and lowered towards the enemy when on guard. */
export function giveSpear(model: CharacterModel, scene: Scene, materials: Materials, hook = false): CharacterModel {
  const hand = model.root.getDescendants(false).find((n) => n.name === 'handR') as TransformNode | undefined;
  if (!hand) return model;
  const spear = new TransformNode('spear', scene), b = new MeshBatch(); spear.parent = hand; spear.position.set(-0.028, -0.082, 0.012);
  b.beam('wood', [0, 0, -0.72], [0, 0, 1.15], 0.032, { tint: 0.45 }); 
  // A long pole for getting down books has a hook in place of a point.
  if (hook) { b.beam('metal', [0, 0, 1.12], [0, 0, 1.36], 0.026, { tint: 0.6 }); for (let i = 0; i < 6; i++) { const at = (k: number): [number, number, number] => [0, 0.075 - Math.cos(k * 0.55) * 0.075, 1.36 + Math.sin(k * 0.55) * 0.085]; b.beam('metal', at(i), at(i + 1), 0.022, { tint: 0.7 }); } }
  else { b.beam('metal', [0, 0, 1.12], [0, 0, 1.3], 0.014, { tint: 0.55 }, 0.07); b.beam('metal', [0, 0, 1.28], [0, 0, 1.44], 0.01, { tint: 0.6 }, 0.035); }
  b.beam('cloth', [0, 0, 1.02], [0, 0, 1.12], 0.05, { tint: [0.1, 0.03, 0.03] });
  b.build('spear', scene, materials.carried, spear, false);
  const UPRIGHT = -1.35, LEVEL = 1.1, update = model.update.bind(model); spear.rotation.x = UPRIGHT;
  model.update = (dt) => { update(dt); spear.rotation.x += ((model.guard ? LEVEL : UPRIGHT) - spear.rotation.x) * Math.min(1, dt * 10); };
  return model;
}

const CLOAKS: Record<string, [number, number, number]> = { white_cloak: [1.25, 1.32, 1.42], ranger_cloak: [0.24, 0.27, 0.25], shepherd_cloak: [0.62, 0.50, 0.34] };
/** Keeps Kael's appearance the same as what he has equipped: armour, cloak, ring, and the glass in Solara's hilt. */
export class Wardrobe {
  private worn = '';
  constructor(private readonly model: CharacterModel, private readonly atmosphere: Atmosphere) {}
  /** `as` is for the last walk: he wears the crown, or it is Wren who is walking, and he is not there. */
  show(e: Partial<Record<EquipSlot, string>>, left?: unknown, as?: 'crown' | 'wren'): void {
    const now = [ARMOUR_MODELS[e.armour ?? ''] ?? '', e.cloak ?? '', e.solaraFitting ?? '', e.umbraFitting ?? '', e.armour ?? '', e.trinket === 'roll_ring', left ?? '', as ?? ''].join(); if (now === this.worn) return;
    this.worn = now; this.atmosphere.removeCasters(this.model.root.getChildMeshes());
    if (as === 'wren') { this.model.change({ ...LOOKS.wren, weapon: undefined, cloak: undefined, plates: undefined, ninth: undefined, seal: undefined, thread: undefined, ring: undefined, crown: undefined }); this.atmosphere.castShadow(this.model.root.getChildMeshes()); return; }
    this.model.change({ weapon: 'twin', scale: 1, model: ARMOUR_MODELS[e.armour ?? ''] ?? LOOKS.kael.model, cloak: CLOAKS[e.cloak ?? ''] ?? LOOKS.kael.cloak, nightiron: e.umbraFitting === 'nightiron_guard', mothguard: e.umbraFitting === 'dusk_guard', noonstone: e.solaraFitting === 'noon_pommel', thornguard: e.umbraFitting === 'thorn_guard', beacon: e.solaraFitting === 'beacon_pommel', plates: e.armour === 'wallwarden_harness' || e.armour === 'quarry_harness' || e.armour === 'front_rank_plate' || e.armour === 'ninth_harness' || e.armour === 'last_harness', thread: e.armour === 'last_harness', candle: e.solaraFitting === 'candle_pommel', latch: e.umbraFitting === 'latch_guard', crown: as === 'crown' ? 'first' : undefined, ninth: e.armour === 'ninth_harness', nightlight: e.solaraFitting === 'nightlight_pommel', bell: e.umbraFitting === 'bell_guard', seal: e.armour === 'sealbearer_harness', lens: e.solaraFitting === 'lens_pommel', quill: e.umbraFitting === 'quill_guard', amber: e.solaraFitting === 'gorse_pommel', whinstone: e.umbraFitting === 'whinstone_guard', lampglass: e.solaraFitting === 'lamp_pommel', keys: e.umbraFitting === 'two_keys_guard', lone: left === 'solara' || left === 'umbra' ? left : undefined, dawnglass: e.solaraFitting === 'dawnglass_pommel', ring: e.trinket === 'roll_ring' });
    this.atmosphere.castShadow(this.model.root.getChildMeshes());
  }
}
