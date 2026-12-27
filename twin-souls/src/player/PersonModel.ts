/** A person: joins a figure (People.ts), its movements (Poses.ts) and its equipment (Gear.ts) behind the CharacterModel contract. */
import { Color3, PBRMaterial, TransformNode, type Scene } from '@babylonjs/core';
import type { Materials } from '../world/Materials';
import { LOOKS, type Look } from './Appearance';
import type { ActionName, CharacterModel } from './CharacterModel';
import { Cloak, equip, type Equipment } from './Gear';
import { createFigure, type Figure } from './People';
import { ACTIONS, climb, crouched, gait, GUARD, POSE_JOINTS, standing, strideLength, type Action, type Pose } from './Poses';

export type LookId = keyof typeof LOOKS;
export function createCharacter(scene: Scene, materials: Materials, look: LookId): CharacterModel { return new PersonModel(scene, materials, LOOKS[look], look); }

class PersonModel implements CharacterModel {
  readonly root: TransformNode;
  height: number;
  speed = 0;
  guard = false;
  climbing = false;
  sneaking = false;
  private readonly body: TransformNode;
  private figure!: Figure;
  private gear!: Equipment;
  private cloak: Cloak | null = null;
  private armed = false;
  private stride = Math.random();
  private time = Math.random() * 10;
  private action: { def: Action; start: number } | null = null;
  /** The angles currently shown. They chase the wanted angles, which gives every change a soft blend. */
  private readonly shown: Record<string, number> = {};
  private leg!: { hip: number; thigh: number; shin: number; ankle: number };

  constructor(private readonly scene: Scene, private readonly materials: Materials, private look: Look, name: string) {
    this.root = new TransformNode(name, scene); this.body = new TransformNode(`${name}:body`, scene); this.body.parent = this.root;
    const scale = look.scale ?? 1; this.body.scaling.setAll(scale); this.height = 1.8 * scale;
    this.dress();
    this.drawWeapons(look.weapon !== 'twin');
    this.update(0.5);
  }

  /** Puts the body, clothes and weapons of the present look on the joints. */
  private dress(): void {
    const { scene, materials, look } = this; this.figure = createFigure(scene, materials, look.model, this.body, look);
    const j = this.figure.joints; this.leg = { hip: j.legL.position.y, thigh: -j.kneeL.position.y, shin: -j.footL.position.y, ankle: j.hips.position.y + j.legL.position.y + j.kneeL.position.y + j.footL.position.y };
    this.gear = equip(scene, materials, j, look);
    if (look.cloak) this.cloak = new Cloak(scene, materials, j.chest, look.cloak);
    if (look.stone) for (const m of this.root.getChildMeshes()) if (!m.name.startsWith('eyes')) m.material = statue(scene, materials);
    if (look.spirit) this.makeSpirit(scene, look.spirit);
  }
  change(part: Partial<Look>): void {
    this.cloak?.dispose(); this.cloak = null; this.figure.skeleton.dispose(); for (const n of this.body.getChildren()) n.dispose(false, false);
    this.look = { ...this.look, ...part }; const scale = this.look.scale ?? 1; this.body.scaling.setAll(scale); this.height = 1.8 * scale; this.dress(); this.drawWeapons(this.armed); this.update(0);
  }

  /** Turns the body into light or shadow. */
  private makeSpirit(scene: Scene, kind: 'light' | 'shadow'): void {
    const m = new PBRMaterial(`spirit:${kind}`, scene), eyes = new PBRMaterial(`spirit-eyes:${kind}`, scene); m.metallic = 0; m.maxSimultaneousLights = 6;
    if (kind === 'light') { m.roughness = 0.6; m.albedoColor = new Color3(1, 0.8, 0.5); m.emissiveColor = new Color3(0.42, 0.24, 0.08); m.alpha = 0.62; m.sheen.isEnabled = true; m.sheen.color = new Color3(1, 0.72, 0.35); m.sheen.intensity = 1; eyes.emissiveColor = new Color3(5, 4, 2.4); }
    else { m.roughness = 0.42; m.albedoColor = new Color3(0.012, 0.006, 0.022); m.emissiveColor = new Color3(0.022, 0.005, 0.06); m.alpha = 0.94; m.sheen.isEnabled = true; m.sheen.color = new Color3(0.45, 0.12, 1); m.sheen.intensity = 0.55; eyes.emissiveColor = new Color3(2.4, 0.8, 4); }
    m.needDepthPrePass = true; eyes.albedoColor = Color3.Black(); eyes.disableLighting = true;
    for (const mesh of this.root.getChildMeshes()) { if (/^(brow|lash|beard|hair)/.test(mesh.name)) mesh.setEnabled(false); else mesh.material = mesh.name.startsWith('eyes') ? eyes : m; mesh.hasVertexAlpha = false; }
  }

  // --- Moving --------------------------------------------------------------

  play(action: ActionName): void { this.action = { def: ACTIONS[action], start: this.time }; }
  clear(): void { this.action = null; }
  drawWeapons(drawn: boolean): void {
    this.armed = drawn; this.gear.inHand.forEach((n) => n.setEnabled(drawn)); this.gear.onBack.forEach((n) => n.setEnabled(!drawn));
  }
  setVisible(visible: boolean): void { this.root.setEnabled(visible); }
  dispose(): void { this.cloak?.dispose(); this.figure.skeleton.dispose(); this.root.dispose(false, false); }

  update(dt: number): void {
    this.time += dt;
    const hunch = this.look.hunch ?? 0, moving = this.speed > 0.08; if (moving) this.stride += dt * this.speed / (this.climbing ? 1.1 : strideLength(this.speed) * this.height / 1.8);
    const upright = this.climbing ? climb(this.stride) : moving ? gait(this.stride, this.speed * 1.8 / this.height, hunch) : this.guard ? { ...GUARD, chest: [GUARD.chest![0] + hunch + Math.sin(this.time * 1.7) * 0.02, -0.1, 0] as Pose['chest'] } : standing(this.time, hunch), base = this.sneaking && !this.climbing ? crouched(upright) : upright;
    const active = this.action && this.sampleAction(this.action.def, this.time - this.action.start), lying = this.climbing || !!active && !!this.action?.def.lying;
    if (this.action && !active) this.action = null;
    const follow = 1 - Math.exp(-dt * (active ? this.action?.def.pace ?? 26 : 16)), s = this.shown, j = this.figure.joints;
    const chase = (key: string, wanted: number) => (s[key] = (s[key] ?? wanted) + (wanted - (s[key] ?? wanted)) * follow);
    for (const joint of POSE_JOINTS) { const a = active?.[joint] ?? base[joint] ?? [0, 0, 0]; chase(`${joint}x`, a[0]); chase(`${joint}y`, a[1]); chase(`${joint}z`, a[2]); }
    const set = (node: string, joint: string, share = 1) => j[node].rotation.set(s[`${joint}x`] * share, s[`${joint}y`] * share, s[`${joint}z`] * share);
    // Bends of the back and neck are shared between two joints, as in a real spine.
    set('hips', 'hips'); set('spine', 'chest', 0.45); set('chest', 'chest', 0.55); set('neck', 'head', 0.4); set('head', 'head', 0.6);
    for (const side of ['L', 'R']) {
      for (const k of ['arm', 'elbow', 'hand', 'leg', 'knee', 'foot']) set(k + side, k + side);
      const out = side === 'L' ? -1 : 1, raise = Math.max(0, -s[`arm${side}x`] - 0.6), holding = this.armed && (this.look.weapon === 'twin' || (side === 'R' && !!this.look.weapon)) || (side === 'L' && !!this.look.shield), curl = holding ? 1 : hunch ? 0.45 : 0.24;
      j[`clav${side}`].rotation.set(0, 0, out * raise * 0.16);
      j[`gripA${side}`].rotation.set(0, 0, -out * curl * 1.35); j[`gripB${side}`].rotation.set(0, 0, -out * curl * 1.75); j[`thumb${side}`].rotation.set(holding ? 0.35 : 0, 0, holding ? -out * 0.65 : 0);
      j[`toe${side}`].rotation.x = Math.min(0, -(s[`hipsx`] + s[`leg${side}x`] + s[`knee${side}x`] + s[`foot${side}x`]) * 0.75);
    }
    const drop = chase('drop', active?.drop ?? 0), free = chase('lying', lying ? 1 : 0), standingHeight = this.leg.hip * -1 + this.leg.ankle + this.leg.thigh + this.leg.shin;
    j.hips.position.y = this.footing() * (1 - free) + (standingHeight - drop) * free;
    // Bent low or fallen, the cloak lies along the back, instead of streaming out behind or standing up from a body on the ground.
    this.cloak?.update(this.time, this.speed, chase('drape', this.sneaking ? -0.3 : lying && !this.climbing ? 0 : s.hipsx + s.chestx), dt);
  }

  /** The height of the hips that puts the lower foot exactly on the ground, worked out from the angles of the legs. */
  private footing(): number {
    const { hip, thigh, shin, ankle } = this.leg, s = this.shown; let reach = 0;
    for (const side of ['L', 'R']) {
      const a = s.hipsx + s[`leg${side}x`], b = a + s[`knee${side}x`], f = b + s[`foot${side}x`], side2 = Math.cos(s[`leg${side}z`]);
      reach = Math.max(reach, (thigh * Math.cos(a) + shin * Math.cos(b)) * side2 + Math.max(ankle * Math.cos(f) + (f > 0 ? 0.115 * Math.sin(f) : -0.05 * Math.sin(f)), 0.02));
    }
    return reach - hip * Math.cos(s.hipsx);
  }

  private sampleAction(action: Action, t: number): Pose | null {
    const base = this.guard ? GUARD : {}, frame = action.frames.find(([time]) => t <= time);
    if (!frame) return action.hold ? { ...base, ...action.frames[action.frames.length - 1][1] } : null;
    return { ...base, ...frame[1] };
  }
}

function statue(scene: Scene, materials: Materials): PBRMaterial {
  const old = scene.getMaterialByName('statue') as PBRMaterial | null; if (old) return old;
  const base = materials.get('ancient'), m = base.clone('statue'); m.albedoTexture = base.albedoTexture; m.bumpTexture = base.bumpTexture; m.metallicTexture = base.metallicTexture; m.albedoColor = new Color3(1.7, 1.7, 1.8); return m;
}
