/**
 * PLACEHOLDER CHARACTERS. A person built from simple shapes and moved by code.
 *
 * The body is a tree of joints: moving the shoulder moves the elbow and hand with it. An animation is just a set of joint
 * angles that changes over time. Walking is worked out with sine waves; actions such as attacks are short lists of poses
 * with times (see ACTIONS), and the code blends smoothly from one pose to the next.
 */
import { Color3, CreateSphere, Mesh, PBRMaterial, TransformNode, VertexBuffer, VertexData, type Scene } from '@babylonjs/core';
import { MeshBatch } from '../world/MeshBatch';
import type { MaterialKey, Materials } from '../world/Materials';
import { LOOKS, type Look } from './Appearance';
import type { ActionName, CharacterModel } from './CharacterModel';

type Joint = 'hips' | 'chest' | 'head' | 'armL' | 'armR' | 'elbowL' | 'elbowR' | 'handL' | 'handR' | 'legL' | 'legR' | 'kneeL' | 'kneeR' | 'footL' | 'footR';
type Angles = [number, number, number];
type Pose = Partial<Record<Joint, Angles>> & { drop?: number };

const SKELETON: [Joint, Joint | null, number, number, number][] = [
  ['hips', null, 0, 0.93, 0], ['chest', 'hips', 0, 0.12, 0], ['head', 'chest', 0, 0.48, 0.01],
  ['armL', 'chest', -0.205, 0.38, 0], ['elbowL', 'armL', 0, -0.28, 0], ['handL', 'elbowL', 0, -0.26, 0],
  ['armR', 'chest', 0.205, 0.38, 0], ['elbowR', 'armR', 0, -0.28, 0], ['handR', 'elbowR', 0, -0.26, 0],
  ['legL', 'hips', -0.1, -0.02, 0], ['kneeL', 'legL', 0, -0.43, 0], ['footL', 'kneeL', 0, -0.41, 0],
  ['legR', 'hips', 0.1, -0.02, 0], ['kneeR', 'legR', 0, -0.43, 0], ['footR', 'kneeR', 0, -0.41, 0],
];

/** Negative x swings a limb forwards; positive x swings it backwards. */
const GUARD: Pose = { hips: [0, 0.35, 0], chest: [0.12, -0.1, 0], armR: [-0.75, 0, 0.12], elbowR: [-0.85, 0, 0], armL: [-0.6, 0, -0.2], elbowL: [-1.0, 0, 0], legL: [-0.35, 0, -0.06], kneeL: [0.45, 0, 0], legR: [0.2, 0, 0.1], kneeR: [0.35, 0, 0], drop: 0.05 };

interface Action { frames: [time: number, pose: Pose][]; hold?: boolean }
const ACTIONS: Record<ActionName, Action> = {
  attack: { frames: [[0.22, { chest: [-0.15, 0.7, 0], armR: [-2.5, 0, 0.5], elbowR: [-1.1, 0, 0], armL: [0.3, 0, -0.4] }], [0.36, { chest: [0.4, -0.7, 0], armR: [-0.75, -0.5, -0.3], elbowR: [-0.15, 0, 0], armL: [0.6, 0, -0.5], legR: [-0.5, 0, 0], kneeR: [0.5, 0, 0], legL: [0.45, 0, 0] }], [0.55, { chest: [-0.1, -0.7, 0], armL: [-2.4, 0, -0.4], elbowL: [-0.9, 0, 0], armR: [0.2, 0, 0.4] }], [0.7, { chest: [0.4, 0.6, 0], armL: [-0.7, 0.5, 0.3], elbowL: [-0.1, 0, 0], armR: [0.5, 0, 0.5] }], [1.0, {}]] },
  heavy: { frames: [[0.5, { chest: [-0.3, 0, 0], armR: [-2.9, 0, -0.1], elbowR: [-0.7, 0, 0], armL: [-2.9, 0, 0.1], elbowL: [-0.7, 0, 0] }], [0.72, { hips: [0.15, 0, 0], chest: [0.75, 0, 0], armR: [-0.8, 0, -0.2], elbowR: [-0.1, 0, 0], armL: [-0.8, 0, 0.2], elbowL: [-0.1, 0, 0], legL: [-0.6, 0, 0], kneeL: [0.8, 0, 0], legR: [0.5, 0, 0], drop: 0.12 }], [1.0, { chest: [0.6, 0, 0], armR: [-0.7, 0, -0.2], armL: [-0.7, 0, 0.2], drop: 0.1 }], [1.3, {}]] },
  cast: { frames: [[0.35, { chest: [-0.2, 0, 0], head: [-0.25, 0, 0], armL: [-2.6, 0, -0.25], elbowL: [-0.2, 0, 0], armR: [-0.3, 0, 0.5] }], [0.95, { chest: [-0.22, 0, 0], head: [-0.25, 0, 0], armL: [-2.7, 0, -0.2], elbowL: [-0.1, 0, 0], armR: [-0.3, 0, 0.5] }], [1.25, {}]] },
  dash: { frames: [[0.1, { hips: [0.45, 0, 0], chest: [0.3, 0, 0], armL: [0.9, 0, -0.3], armR: [0.9, 0, 0.3], legL: [-0.9, 0, 0], kneeL: [0.9, 0, 0], legR: [0.7, 0, 0], drop: 0.16 }], [0.3, { hips: [0.45, 0, 0], chest: [0.3, 0, 0], armL: [0.9, 0, -0.3], armR: [0.9, 0, 0.3], legL: [-0.9, 0, 0], kneeL: [0.9, 0, 0], legR: [0.7, 0, 0], drop: 0.16 }], [0.5, {}]] },
  defend: { hold: true, frames: [[0.18, { hips: [0, 0.3, 0], chest: [0.18, 0, 0], armR: [-1.45, -0.6, 0], elbowR: [-1.0, 0, 0], armL: [-1.45, 0.6, 0], elbowL: [-1.0, 0, 0], legL: [-0.5, 0, 0], kneeL: [0.8, 0, 0], legR: [0.25, 0, 0], kneeR: [0.5, 0, 0], drop: 0.12 }]] },
  hurt: { frames: [[0.1, { hips: [-0.15, 0, 0], chest: [-0.4, 0.3, 0], head: [0.3, 0, 0], armL: [-0.4, 0, -0.6], armR: [-0.4, 0, 0.6], legR: [0.4, 0, 0] }], [0.45, {}]] },
  drink: { frames: [[0.3, { head: [-0.4, 0, 0], armR: [-1.6, -0.5, 0], elbowR: [-1.9, 0, 0] }], [0.9, { head: [-0.5, 0, 0], armR: [-1.7, -0.5, 0], elbowR: [-1.95, 0, 0] }], [1.2, {}]] },
  speak: { frames: [[0.3, { chest: [0.1, 0, 0], armR: [-1.2, 0, 0.1], elbowR: [-0.35, 0, 0] }], [1.0, { chest: [0.12, 0, 0], armR: [-1.25, 0, 0.1], elbowR: [-0.3, 0, 0] }], [1.3, {}]] },
  reach: { frames: [[0.25, { chest: [0.35, 0, 0], armR: [-1.1, 0, 0], elbowR: [-0.2, 0, 0], drop: 0.05 }], [0.6, {}]] },
  jump: { frames: [[0.12, { armL: [-0.7, 0, -0.5], armR: [-0.5, 0, 0.5], legL: [-0.75, 0, 0], kneeL: [1.0, 0, 0], legR: [0.2, 0, 0], kneeR: [0.6, 0, 0] }], [0.5, { armL: [-0.4, 0, -0.6], armR: [-0.4, 0, 0.6], legL: [-0.4, 0, 0], kneeL: [0.5, 0, 0], legR: [0.1, 0, 0], kneeR: [0.3, 0, 0] }], [0.7, {}]] },
  fall: { hold: true, frames: [[0.4, { hips: [-0.2, 0, 0.1], chest: [0.5, 0, 0], legL: [-1.2, 0, 0], kneeL: [2.0, 0, 0], legR: [-0.4, 0, 0], kneeR: [1.9, 0, 0], drop: 0.48 }], [0.95, { hips: [1.5, 0, 0.1], chest: [0.05, 0, 0], head: [0, 0.8, 0], armL: [-2.4, 0, -0.5], armR: [-0.5, 0, 0.7], legL: [0.05, 0, 0], legR: [0.05, 0, 0.1], kneeL: [0.1, 0, 0], drop: 0.8 }]] },
  kneel: { hold: true, frames: [[0.6, { hips: [0.1, 0, 0], chest: [0.35, 0, 0], head: [0.45, 0, 0], armL: [-0.5, 0, 0.1], elbowL: [-0.7, 0, 0], armR: [-0.5, 0, -0.1], elbowR: [-0.7, 0, 0], legL: [-1.45, 0, 0], kneeL: [1.6, 0, 0], legR: [-0.05, 0, 0], kneeR: [1.65, 0, 0], drop: 0.43 }]] },
};

export type LookId = keyof typeof LOOKS;
export function createCharacter(scene: Scene, materials: Materials, look: LookId): CharacterModel {
  return new HumanoidModel(scene, materials, LOOKS[look], look);
}

class HumanoidModel implements CharacterModel {
  readonly root: TransformNode;
  readonly height: number;
  speed = 0;
  climbing = false;
  guard = false;
  private readonly joints = {} as Record<Joint, TransformNode>;
  private readonly body: TransformNode;
  private readonly inHand: TransformNode[] = [];
  private readonly onBack: TransformNode[] = [];
  private cloak: Cloak | null = null;
  private stride = 0;
  private time = Math.random() * 10;
  private action: { def: Action; start: number } | null = null;
  /** The angles currently shown. They chase the wanted angles, which gives every change a soft blend. */
  private readonly shown: Record<string, number> = {};

  constructor(private readonly scene: Scene, private readonly materials: Materials, private readonly look: Look, name: string) {
    this.root = new TransformNode(`${name}`, scene);
    this.body = new TransformNode(`${name}:body`, scene);
    this.body.parent = this.root;
    const scale = look.scale ?? 1;
    this.body.scaling.set(scale * (look.bulk ?? 1), scale, scale * (look.bulk ?? 1));
    this.height = 1.8 * scale;
    for (const [joint, parent, x, y, z] of SKELETON) {
      const node = new TransformNode(`${name}:${joint}`, scene);
      node.parent = parent ? this.joints[parent] : this.body;
      node.position.set(x, y, z);
      this.joints[joint] = node;
    }
    this.buildBody();
    this.buildWeapons();
    this.drawWeapons(look.weapon !== 'twin');
    if (look.spirit) this.makeSpirit(look.spirit);
    this.update(0.5);
  }

  // --- Building the body ---------------------------------------------------

  private part(parent: TransformNode, build: (b: MeshBatch) => void): Mesh[] {
    const batch = new MeshBatch();
    build(batch);
    const meshes = batch.build(parent.name, this.scene, this.materials, parent, false);
    if (this.look.stone) meshes.forEach((m) => { m.material = this.materials.get('ancient'); });
    return meshes;
  }

  private buildBody(): void {
    const l = this.look, j = this.joints;
    const torso: MaterialKey = l.torsoMaterial ?? 'cloth';
    const leather: [number, number, number] = [0.13, 0.075, 0.045];

    this.part(j.hips, (b) => {
      b.lathe('cloth', 0, 0, 0, [[0.02, -0.1], [0.13, -0.08], [0.165, 0], [0.16, 0.08], [0.145, 0.14]], 1.06, 0.8, { tint: l.legs });
      b.lathe('leather', 0, 0.085, 0, [[0.155, 0], [0.168, 0.01], [0.168, 0.05], [0.155, 0.06]], 1.05, 0.82, { tint: leather });
      b.box('metal', 0, 0.09, 0.138, 0.06, 0.05, 0.015, { tint: 0.8 });
      if (l.skirt) {
        const s = l.skirt;
        b.lathe(l.torsoMaterial === 'leather' ? 'leather' : 'cloth', 0, 0.1, 0, [[0.15, 0], [0.19, -s * 0.35], [0.215 + s * 0.1, -s]], 1.05, 0.88, { tint: l.tabard ?? l.torso, sides: 16 });
      }
      if (l.leatherwork) {
        b.box('leather', 0.17, -0.02, 0.05, 0.07, 0.11, 0.1, { tint: leather, rough: 0.008 });
        b.box('leather', -0.165, 0, 0.08, 0.06, 0.08, 0.08, { tint: leather, rough: 0.008 });
        b.cylinder('leather', -0.17, -0.02, -0.06, 0.05, 0.12, { tint: 0.3 });
      }
      if (l.apron) b.patch('cloth', [-0.14, -0.42, 0.21], [0.28, 0, 0], [0, 0.52, -0.06], [0, 0, 1], 0.03, { tint: l.apron[0] * 1.4, tile: 0.5 });
    });

    this.part(j.chest, (b) => {
      b.lathe(torso, 0, 0, 0, [[0.13, -0.02], [0.148, 0.05], [0.165, 0.17], [0.182, 0.27], [0.176, 0.35], [0.13, 0.42], [0.066, 0.45]], 1.1, 0.74, { tint: l.torso, sides: 16 });
      b.lathe('skin', 0, 0.42, 0.005, [[0.062, 0], [0.056, 0.06], [0.06, 0.12]], 1, 1, { tint: l.skin });
      if (l.leatherwork || l.mail) for (const s of [-1, 1]) {
        // Layered shoulder guards.
        const m: MaterialKey = l.leatherwork ? 'leather' : 'metal', t = l.leatherwork ? leather : l.torso;
        for (let i = 0; i < 3; i++) b.ball(m, s * (0.195 + i * 0.018), 0.41 - i * 0.042, 0, 0.17 - i * 0.012, 0.09, 0.19 - i * 0.01, { tint: t.map((c) => c * (1.25 - i * 0.12)) as never, rz: -s * 0.5 });
      }
      if (l.leatherwork) {
        // Straps for the scabbards, crossing the chest, with rivets.
        for (const s of [-1, 1]) b.beam('leather', [s * 0.16, 0.4, 0.1], [-s * 0.13, 0.03, 0.115], 0.014, { tint: leather }, 0.045);
        b.ball('metal', 0, 0.22, 0.14, 0.05, 0.05, 0.02, { tint: 0.7 });
        for (let i = 0; i < 3; i++) for (const s of [-1, 1]) b.ball('metal', s * 0.1, 0.1 + i * 0.09, 0.118, 0.014, 0.014, 0.01, { tint: 0.5 });
      }
      if (l.tabard) for (const s of [-1, 1]) b.patch('cloth', [-0.12, -0.02, s * 0.118], [0.24, 0, 0], [0, 0.42, -s * 0.0], [0, 0, s], 0.028, { tint: l.tabard[0] * 1.6 + 0.04, tile: 0.5 });
      if (l.cloak || l.hood) b.lathe('cloth', 0, 0.36, -0.01, [[0.2, 0], [0.19, 0.05], [0.125, 0.1], [0.095, 0.13], [0.11, 0.155]], 1.05, 0.86, { tint: l.cloak ?? l.hood, sides: 16 });
    });

    this.part(j.head, (b) => {
      b.lathe('skin', 0, 0, 0.012, [[0.02, 0.005], [0.052, 0.012], [0.07, 0.05], [0.078, 0.1], [0.081, 0.15], [0.075, 0.2], [0.05, 0.24], [0.005, 0.255]], 0.95, 1.14, { tint: l.skin, sides: 16 });
      b.beam('skin', [0, 0.14, 0.1], [0, 0.095, 0.125], 0.022, { tint: l.skin }, 0.024);
      for (const s of [-1, 1]) {
        b.ball('skin', s * 0.079, 0.115, 0.01, 0.016, 0.05, 0.032, { tint: l.skin });
        if (!l.eyes) { b.ball('paper', s * 0.03, 0.138, 0.091, 0.024, 0.014, 0.012, { tint: 1 }); b.ball('black', s * 0.03, 0.138, 0.096, 0.011, 0.013, 0.007); }
        b.box('hair', s * 0.031, 0.155, 0.093, 0.036, 0.009, 0.014, { tint: l.hair ?? 0.1, rz: -s * 0.14 });
      }
      if (l.hair && !l.bald) {
        b.ball('hair', 0, 0.178, -0.006, 0.18, 0.18, 0.212, { tint: l.hair, rx: -0.12 });
        for (let i = 0; i < 5; i++) b.beam('hair', [(i - 2) * 0.03, 0.262, 0.03], [(i - 2) * 0.042 + 0.008, 0.2, 0.094 - Math.abs(i - 2) * 0.008], 0.022, { tint: l.hair }, 0.036);
        for (let i = 0; i < 7; i++) {
          const a = -1.35 + i * 0.45, length = l.longHair ? 0.2 : 0.1;
          b.beam('hair', [Math.sin(a) * 0.075, 0.18, -Math.cos(a) * 0.08 - 0.005], [Math.sin(a) * 0.1, 0.18 - length, -Math.cos(a) * 0.1 - 0.008], 0.035, { tint: l.hair.map((c) => c * (0.8 + (i % 3) * 0.25)) as never }, 0.05);
        }
      }
      if (l.beard && l.hair) {
        b.ball('hair', 0, 0.045, 0.055, 0.115, 0.1, 0.1, { tint: l.hair });
        b.box('hair', 0, 0.072, 0.092, 0.06, 0.014, 0.022, { tint: l.hair });
      }
      if (l.helmet) {
        b.lathe('metal', 0, 0.13, 0.008, [[0.1, 0], [0.102, 0.05], [0.09, 0.1], [0.055, 0.145], [0.004, 0.165]], 0.98, 1.14, { tint: l.torso.map((c) => c * 1.5) as never, sides: 16 });
        b.box('metal', 0, 0.085, 0.122, 0.022, 0.08, 0.012, { tint: l.torso.map((c) => c * 1.5) as never });
        b.lathe('metal', 0, -0.04, -0.01, [[0.13, 0], [0.1, 0.1], [0.096, 0.18]], 1, 1, { tint: l.torso });
      }
      if (l.hood) b.lathe('cloth', 0, 0, -0.022, [[0.13, -0.03], [0.112, 0.06], [0.112, 0.15], [0.09, 0.225], [0.004, 0.272]], 1, 1.02, { tint: l.hood, sides: 16 });
    });
    if (l.eyes) for (const s of [-1, 1]) {
      const eye = CreateSphere('eye', { diameter: 0.02, segments: 6 }, this.scene);
      eye.parent = j.head; eye.position.set(s * 0.03, 0.135, 0.098);
      eye.material = this.materials.glow(`eye:${l.eyes}`, new Color3(...l.eyes), 5);
    }

    for (const s of ['L', 'R'] as const) {
      const side = s === 'L' ? -1 : 1;
      this.part(j[`arm${s}`], (b) => b.lathe(l.mail ? 'metal' : 'cloth', 0, 0, 0, [[0.03, 0.055], [0.062, 0.03], [0.066, -0.05], [0.058, -0.16], [0.047, -0.27], [0.03, -0.31]], 1, 1, { tint: l.sleeves }));
      this.part(j[`elbow${s}`], (b) => {
        b.lathe('cloth', 0, 0, 0, [[0.03, 0.03], [0.048, 0], [0.05, -0.08], [0.036, -0.22], [0.032, -0.25]], 1, 1, { tint: l.sleeves });
        if (l.leatherwork || l.mail) {
          b.lathe('leather', 0, 0, 0, [[0.05, -0.05], [0.057, -0.07], [0.046, -0.21], [0.043, -0.22]], 1.02, 1.02, { tint: leather });
          for (const y of [-0.1, -0.16]) b.lathe('leather', 0, y, 0, [[0.055, 0], [0.057, -0.01], [0.054, -0.02]], 1.02, 1.02, { tint: 0.04 });
        }
      });
      this.part(j[`hand${s}`], (b) => {
        const tint = l.leatherwork ? leather : l.skin, m: MaterialKey = l.leatherwork ? 'leather' : 'skin';
        b.ball(m, 0, -0.045, 0.005, 0.042, 0.095, 0.075, { tint });
        b.ball(m, 0, -0.085, 0.02, 0.038, 0.06, 0.06, { tint });
        b.beam(m, [-side * 0.012, -0.03, 0.03], [-side * 0.02, -0.075, 0.055], 0.02, { tint });
      });
      this.part(j[`leg${s}`], (b) => b.lathe('cloth', 0, 0, 0, [[0.05, 0.05], [0.092, 0], [0.088, -0.12], [0.07, -0.3], [0.056, -0.43], [0.035, -0.46]], 1, 1.05, { tint: l.legs }));
      this.part(j[`knee${s}`], (b) => {
        b.lathe('cloth', 0, 0, 0, [[0.035, 0.04], [0.057, 0], [0.062, -0.1], [0.045, -0.3]], 1, 1.08, { tint: l.legs });
        b.lathe('leather', 0, 0, 0, [[0.066, -0.1], [0.071, -0.12], [0.058, -0.28], [0.05, -0.4]], 1, 1.1, { tint: l.boots });
      });
      this.part(j[`foot${s}`], (b) => { b.ball('leather', 0, -0.025, 0.045, 0.1, 0.1, 0.27, { tint: l.boots }); b.box('leather', 0, -0.07, 0.04, 0.09, 0.025, 0.25, { tint: 0.05 }); });
    }
    if (l.cloak) this.cloak = new Cloak(this.scene, this.materials, j.chest, l.cloak);
  }

  private buildWeapons(): void {
    const { weapon, shield } = this.look, j = this.joints;
    const holder = (parent: TransformNode, list: TransformNode[]) => { const n = new TransformNode('weapon', this.scene); n.parent = parent; list.push(n); return n; };
    const sword = (parent: TransformNode, length: number, width: number, accent?: 'solara' | 'umbra') => this.part(parent, (b) => {
      // The blade points along +z from the hand.
      b.beam('metal', [0, 0, 0.06], [0, 0, length * 0.9], 0.012, { tint: 1.1 }, width);
      b.beam('metal', [0, 0, length * 0.88], [0, 0, length], 0.009, { tint: 1.1 }, width * 0.55);
      b.beam('black', [0, 0, 0.08], [0, 0, length * 0.7], 0.0135, {}, width * 0.2);
      b.box(accent === 'solara' ? 'gold' : 'metal', 0, -0.016, 0.055, 0.2 * (width / 0.045), 0.032, 0.03, { tint: accent === 'umbra' ? 0.25 : 0.9 });
      b.beam('leather', [0, 0, -0.1], [0, 0, 0.05], 0.028, { tint: 0.09 });
      b.ball(accent === 'solara' ? 'gold' : 'metal', 0, 0, -0.115, 0.045, 0.045, 0.045, { tint: accent === 'umbra' ? 0.25 : 0.9 });
    });
    if (weapon === 'twin') {
      for (const [hand, accent] of [[j.handL, 'solara'], [j.handR, 'umbra']] as const) { const h = holder(hand, this.inHand); h.position.set(0, -0.07, 0.015); sword(h, 0.92, 0.045, accent); }
      for (const [s, accent] of [[-1, 'solara'], [1, 'umbra']] as const) {
        // Scabbard on the back. The hilt rises over the shoulder.
        const back = holder(j.chest, this.onBack);
        back.position.set(s * 0.15, 0.5, -0.19); back.rotation.set(Math.PI / 2 + 0.06, -s * 0.42, 0);
        sword(back, 0.8, 0.045, accent);
        const sheath = new TransformNode('sheath', this.scene); sheath.parent = j.chest; sheath.position.copyFrom(back.position); sheath.rotation.copyFrom(back.rotation);
        this.part(sheath, (b) => { b.beam('leather', [0, 0, 0.09], [0, 0, 0.88], 0.032, { tint: accent === 'solara' ? [0.16, 0.09, 0.05] : [0.05, 0.045, 0.05] }, 0.07); b.beam('metal', [0, 0, 0.85], [0, 0, 0.92], 0.036, { tint: 0.5 }, 0.06); b.beam('metal', [0, 0, 0.085], [0, 0, 0.12], 0.037, { tint: 0.5 }, 0.075); });
      }
    } else if (weapon === 'sword') {
      const h = holder(j.handR, this.inHand); h.position.set(0, -0.07, 0.015); sword(h, 0.85, 0.05);
    } else if (weapon === 'greatsword') {
      const h = holder(j.handR, this.inHand); h.position.set(0, -0.07, 0.015); sword(h, 1.35, 0.13);
    } else if (weapon === 'hammer') {
      const h = holder(j.handR, this.inHand); h.position.set(0, -0.07, 0);
      this.part(h, (b) => { b.beam('wood', [0, 0, -0.1], [0, 0, 0.42], 0.03, { tint: 0.7 }); b.box('metal', 0, -0.09, 0.42, 0.06, 0.18, 0.07, { tint: 0.4 }); });
    }
    if (shield) this.part(j.elbowL, (b) => { b.ball('planks', -0.07, -0.16, 0, 0.05, 0.62, 0.52, { tint: [0.9, 0.18, 0.16] }); b.ball('metal', -0.1, -0.16, 0, 0.05, 0.14, 0.14, { tint: 0.7 }); });
  }

  /** Turns the body into light or shadow. */
  private makeSpirit(kind: 'light' | 'shadow'): void {
    const m = new PBRMaterial(`spirit:${kind}`, this.scene);
    m.metallic = 0; m.roughness = 1; m.maxSimultaneousLights = 6;
    if (kind === 'light') { m.albedoColor = new Color3(1, 0.8, 0.5); m.emissiveColor = new Color3(1.1, 0.72, 0.3); m.alpha = 0.72; }
    else { m.albedoColor = new Color3(0.01, 0.005, 0.02); m.emissiveColor = new Color3(0.035, 0.008, 0.09); m.alpha = 0.93; }
    m.needDepthPrePass = true;
    for (const mesh of this.root.getChildMeshes()) if (!mesh.name.startsWith('eye')) mesh.material = m;
    if (kind === 'shadow') for (const s of [-1, 1]) {
      const eye = CreateSphere('eye', { diameter: 0.022, segments: 6 }, this.scene);
      eye.parent = this.joints.head; eye.position.set(s * 0.03, 0.138, 0.1); eye.material = this.materials.glow('eye:wrath', new Color3(0.6, 0.2, 1), 4);
    }
  }

  // --- Moving --------------------------------------------------------------

  play(action: ActionName): void { this.action = { def: ACTIONS[action], start: this.time }; }
  clear(): void { this.action = null; }
  drawWeapons(drawn: boolean): void {
    this.inHand.forEach((n) => n.setEnabled(drawn));
    this.onBack.forEach((n) => n.setEnabled(!drawn));
  }
  setVisible(visible: boolean): void { this.root.setEnabled(visible); }
  dispose(): void { this.cloak?.dispose(); this.root.dispose(false, false); }

  update(dt: number): void {
    this.time += dt;
    const pose = this.basePose(dt);
    const active = this.action && this.sampleAction(this.action.def, this.time - this.action.start);
    if (this.action && !active) this.action = null;
    const follow = 1 - Math.exp(-dt * (active ? 26 : 14));
    const chase = (key: string, wanted: number) => (this.shown[key] = (this.shown[key] ?? wanted) + (wanted - (this.shown[key] ?? wanted)) * follow);
    for (const [joint] of SKELETON) {
      const a = active?.[joint] ?? pose[joint] ?? [0, 0, 0];
      this.joints[joint].rotation.set(chase(`${joint}x`, a[0]), chase(`${joint}y`, a[1]), chase(`${joint}z`, a[2]));
    }
    this.joints.hips.position.y = 0.93 - chase('drop', active?.drop ?? pose.drop ?? 0);
    this.cloak?.update(this.time, this.speed, this.shown.hipsx ?? 0);
  }

  /** Standing, walking or running, depending on speed. */
  private basePose(dt: number): Pose {
    const hunch = this.look.hunch ?? 0, breathe = Math.sin(this.time * 1.7) * 0.02;
    const run = Math.min(1, Math.max(0, (this.speed - 3) / 4)), walk = Math.min(1, this.speed / 1.6);
    // Longer strides at higher speed keep the feet from sliding.
    this.stride += dt * this.speed * (2.9 - run * 1.25);
    if (this.climbing) { // Opposite hand and foot reach up together.
      const s = Math.sin(this.stride * 0.8);
      return { chest: [0.06, s * 0.08, 0], head: [-0.25, 0, 0], armL: [-2.2 - s * 0.45, 0, -0.1], armR: [-2.2 + s * 0.45, 0, 0.1], elbowL: [-0.5 + s * 0.35, 0, 0], elbowR: [-0.5 - s * 0.35, 0, 0], legL: [-0.6 + s * 0.45, 0, -0.06], legR: [-0.6 - s * 0.45, 0, 0.06], kneeL: [0.95 - s * 0.55, 0, 0], kneeR: [0.95 + s * 0.55, 0, 0] };
    }
    if (walk < 0.05) {
      if (this.guard) return { ...GUARD, chest: [GUARD.chest![0] + breathe + hunch, -0.1, 0] };
      return { chest: [hunch + breathe, 0, 0], head: [-hunch * 0.6 - breathe, Math.sin(this.time * 0.4) * 0.12, hunch * Math.sin(this.time * 0.9) * 0.6], armL: [-hunch * 0.7 + breathe, 0, -0.09], armR: [-hunch * 0.7 + breathe, 0, 0.09], elbowL: [-0.18, 0, 0], elbowR: [-0.18, 0, 0], legL: [0, 0, -0.04], legR: [0, 0, 0.04] };
    }
    const p = Math.sin(this.stride), q = Math.cos(this.stride), swing = (0.42 + run * 0.45) * walk;
    const knee = (phase: number) => Math.max(0, phase) * (0.75 + run * 0.85) * walk + 0.08;
    return {
      hips: [run * 0.1, p * 0.1, 0], chest: [0.04 + run * 0.16 + hunch, -p * 0.2, q * hunch * 0.25], head: [-run * 0.12 - hunch * 0.6, p * 0.08, 0],
      legL: [p * swing - run * 0.12, 0, 0], legR: [-p * swing - run * 0.12, 0, 0], kneeL: [knee(-q), 0, 0], kneeR: [knee(q), 0, 0],
      footL: [-p * 0.2, 0, 0], footR: [p * 0.2, 0, 0],
      armL: [-p * swing * 0.8 - hunch * 0.8, 0, -0.12], armR: [p * swing * 0.8 - hunch * 0.8, 0, 0.12], elbowL: [-0.25 - run * 0.95, 0, 0], elbowR: [-0.25 - run * 0.95, 0, 0],
      drop: Math.abs(p) * 0.03 * walk + run * 0.03,
    };
  }

  private sampleAction(action: Action, t: number): Pose | null {
    const base = this.guard ? GUARD : {};
    const frame = action.frames.find(([time]) => t <= time);
    if (!frame) return action.hold ? { ...base, ...action.frames[action.frames.length - 1][1] } : null;
    return { ...base, ...frame[1] };
  }
}

/** A sheet of cloth whose points sway. Not a real cloth simulation, but it reads as one from behind. */
class Cloak {
  private static readonly W = 8;
  private static readonly H = 10;
  private readonly mesh: Mesh;
  private readonly positions: Float32Array;
  private readonly normals: Float32Array;
  private readonly indices: number[] = [];
  private lift = 0;

  constructor(scene: Scene, materials: Materials, parent: TransformNode, colour: [number, number, number]) {
    const { W, H } = Cloak, count = (W + 1) * (H + 1), uvs: number[] = [], colours: number[] = [];
    this.positions = new Float32Array(count * 3); this.normals = new Float32Array(count * 3);
    for (let y = 0; y <= H; y++) for (let x = 0; x <= W; x++) {
      uvs.push(x / W, y / H * 1.6);
      const wear = 1 - (y / H) * 0.35 + (x % 2) * 0.12;
      colours.push(colour[0] * wear, colour[1] * wear, colour[2] * wear, 1);
      if (x < W && y < H) { const a = y * (W + 1) + x; this.indices.push(a, a + 1, a + W + 1, a + 1, a + W + 2, a + W + 1); }
    }
    this.mesh = new Mesh('cloak', scene);
    this.mesh.setVerticesData(VertexBuffer.PositionKind, this.positions, true);
    this.mesh.setVerticesData(VertexBuffer.NormalKind, this.normals, true);
    this.mesh.setVerticesData(VertexBuffer.UVKind, uvs); this.mesh.setVerticesData(VertexBuffer.ColorKind, colours);
    this.mesh.setIndices(this.indices);
    const base = materials.get('cloth');
    const m = base.clone('cloak-cloth'); m.albedoTexture = base.albedoTexture; m.bumpTexture = base.bumpTexture; m.backFaceCulling = false; m.twoSidedLighting = true;
    this.mesh.material = m; this.mesh.parent = parent; this.mesh.receiveShadows = true; this.mesh.isPickable = false; this.mesh.alwaysSelectAsActiveMesh = true;
  }

  update(time: number, speed: number, lean: number): void {
    const { W, H } = Cloak;
    const wanted = Math.min(0.85, speed * 0.1);
    this.lift += (wanted - this.lift) * 0.12;
    for (let y = 0, i = 0; y <= H; y++) for (let x = 0; x <= W; x++, i += 3) {
      const u = x / W * 2 - 1, v = y / H, flutter = 0.02 + Math.min(speed, 7) * 0.012;
      const wave = Math.sin(time * (2 + speed) - v * 5 + u * 1.6) * flutter * v + Math.cos(u * 9) * 0.014 * v;
      const swing = (this.lift + lean) * v * v * 0.9 + v * 0.07;
      this.positions[i] = u * (0.185 + v * 0.15);
      this.positions[i + 1] = 0.42 - v * 1.12 * Math.cos(swing * 0.75);
      // Wraps slightly round the shoulders at the top.
      this.positions[i + 2] = -0.125 - v * 1.05 * Math.sin(swing) - wave + u * u * (0.085 - v * 0.02) - Math.sin(Math.min(1, v * 2.5) * Math.PI / 2) * 0.1;
    }
    VertexData.ComputeNormals(this.positions, this.indices, this.normals);
    this.mesh.updateVerticesData(VertexBuffer.PositionKind, this.positions);
    this.mesh.updateVerticesData(VertexBuffer.NormalKind, this.normals);
  }
  dispose(): void { this.mesh.dispose(); }
}
