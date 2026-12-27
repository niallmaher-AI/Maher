/**
 * Animals. PLACEHOLDER models made of simple shapes, like the people. Each has one body and, for the larger ones, four legs
 * that swing. What an animal decides to do is in story/VillageLife.ts; this file only moves and draws it.
 */
import { TransformNode, type AbstractMesh, type Scene } from '@babylonjs/core';
import type { CollisionWorld } from './CollisionWorld';
import type { Materials } from './Materials';
import { MeshBatch } from './MeshBatch';

/** How far back a sitting cat leans, in radians. */
const SIT = 0.55;
export type AnimalKind = 'dog' | 'ewe' | 'deer' | 'hen' | 'crow' | 'cat';
type Rgb = [number, number, number];

interface Shape { /** Shoulder height, which is where the legs hang from. */ hip: number; legs?: { x: number; front: number; back: number; thick: number; tint: Rgb; /** Colour of the feet, if they differ. */ feet?: Rgb }; stride: number; body: (b: MeshBatch) => void }

const DOG: Rgb = [0.2, 0.13, 0.075], DOG_DARK: Rgb = [0.075, 0.055, 0.045], WOOL: Rgb = [0.5, 0.46, 0.39], FACE: Rgb = [0.09, 0.075, 0.065], DEER: Rgb = [0.27, 0.165, 0.09], HEN: Rgb = [0.33, 0.17, 0.08], CROW: Rgb = [0.022, 0.022, 0.03], CAT: Rgb = [0.028, 0.027, 0.03], CAT_WHITE: Rgb = [0.82, 0.79, 0.74];
const SHAPES: Record<AnimalKind, Shape> = {
  dog: { hip: 0.4, stride: 9, legs: { x: 0.09, front: 0.2, back: -0.2, thick: 0.07, tint: DOG_DARK }, body: (b) => {
    b.ball('cloth', 0, 0.47, 0.12, 0.27, 0.31, 0.44, { tint: DOG }); b.ball('cloth', 0, 0.47, -0.16, 0.23, 0.26, 0.42, { tint: DOG }); b.ball('cloth', 0, 0.43, 0.2, 0.2, 0.26, 0.24, { tint: [0.34, 0.28, 0.2] });
    b.beam('cloth', [0, 0.52, 0.24], [0, 0.69, 0.38], 0.14, { tint: DOG }); b.ball('cloth', 0, 0.73, 0.42, 0.19, 0.18, 0.22, { tint: DOG }); b.ball('cloth', 0, 0.695, 0.54, 0.09, 0.085, 0.19, { tint: DOG_DARK }); b.ball('black', 0, 0.72, 0.63, 0.035, 0.03, 0.03);
    for (const s of [-1, 1]) { b.box('cloth', s * 0.085, 0.72, 0.38, 0.03, 0.12, 0.08, { rz: s * 0.45, tint: DOG_DARK }); b.ball('black', s * 0.052, 0.76, 0.51, 0.026, 0.026, 0.02); }
    b.cylinder('leather', 0, 0.56, 0.3, 0.19, 0.04, { rx: 0.7, sides: 12, tint: [0.3, 0.06, 0.04] }); b.beam('cloth', [0, 0.52, -0.34], [0, 0.72, -0.52], 0.055, { tint: DOG_DARK });
  } },
  ewe: { hip: 0.42, stride: 7, legs: { x: 0.12, front: 0.24, back: -0.24, thick: 0.065, tint: FACE }, body: (b) => {
    b.ball('cloth', 0, 0.62, 0, 0.52, 0.5, 0.86, { tint: WOOL, tile: 0.5 }); for (let i = 0; i < 9; i++) { const a = i * 2.1; b.ball('cloth', Math.cos(a) * 0.16, 0.66 + Math.sin(i * 1.3) * 0.11, -0.32 + i * 0.075, 0.27, 0.26, 0.26, { tint: WOOL }); }
    b.beam('cloth', [0, 0.72, 0.36], [0, 0.86, 0.5], 0.15, { tint: WOOL }); b.ball('cloth', 0, 0.87, 0.58, 0.15, 0.18, 0.27, { tint: FACE }); b.ball('cloth', 0, 0.97, 0.5, 0.17, 0.1, 0.15, { tint: WOOL });
    for (const s of [-1, 1]) b.box('cloth', s * 0.12, 0.89, 0.5, 0.13, 0.035, 0.06, { rz: s * -0.3, tint: FACE });
  } },
  deer: { hip: 0.78, stride: 8, legs: { x: 0.11, front: 0.33, back: -0.33, thick: 0.055, tint: [0.2, 0.125, 0.07] }, body: (b) => {
    b.ball('cloth', 0, 0.92, 0.14, 0.34, 0.42, 0.62, { tint: DEER }); b.ball('cloth', 0, 0.94, -0.2, 0.32, 0.38, 0.6, { tint: DEER }); b.ball('cloth', 0, 0.95, -0.48, 0.13, 0.16, 0.1, { tint: [0.6, 0.55, 0.47] });
    b.beam('cloth', [0, 1.02, 0.36], [0, 1.4, 0.56], 0.13, { tint: DEER }); b.ball('cloth', 0, 1.45, 0.64, 0.13, 0.15, 0.27, { tint: DEER }); b.ball('black', 0, 1.42, 0.77, 0.04, 0.035, 0.03);
    for (const s of [-1, 1]) b.box('cloth', s * 0.1, 1.49, 0.55, 0.04, 0.16, 0.07, { rz: s * -0.8, tint: DEER });
  } },
  hen: { hip: 0.12, stride: 14, body: (b) => {
    b.ball('cloth', 0, 0.2, 0, 0.17, 0.18, 0.27, { tint: HEN }); b.box('cloth', 0, 0.22, -0.14, 0.05, 0.13, 0.09, { rx: -0.5, tint: [0.14, 0.08, 0.05] }); b.ball('cloth', 0, 0.33, 0.12, 0.085, 0.13, 0.085, { tint: HEN });
    b.box('cloth', 0, 0.38, 0.12, 0.014, 0.045, 0.07, { tint: [0.5, 0.03, 0.02] }); b.box('gold', 0, 0.325, 0.18, 0.02, 0.02, 0.045, { tint: 0.8 }); for (const s of [-1, 1]) b.box('gold', s * 0.04, 0, 0, 0.014, 0.13, 0.014, { tint: 0.7 });
  } },
  // Black, with a white face, chest and feet.
  cat: { hip: 0.17, stride: 13, legs: { x: 0.042, front: 0.105, back: -0.115, thick: 0.042, tint: CAT, feet: CAT_WHITE }, body: (b) => {
    b.ball('hair', 0, 0.205, 0.06, 0.125, 0.145, 0.21, { tint: CAT }); b.ball('hair', 0, 0.205, -0.09, 0.13, 0.145, 0.22, { tint: CAT }); b.ball('hair', 0, 0.19, 0.135, 0.085, 0.125, 0.09, { tint: CAT_WHITE }); b.ball('hair', 0, 0.15, 0.02, 0.085, 0.06, 0.2, { tint: CAT_WHITE });
    b.beam('hair', [0, 0.22, 0.11], [0, 0.285, 0.165], 0.095, { tint: CAT }); b.ball('hair', 0, 0.305, 0.195, 0.142, 0.125, 0.128, { tint: CAT }); b.ball('hair', 0, 0.278, 0.243, 0.08, 0.062, 0.058, { tint: CAT_WHITE }); b.ball('hair', 0, 0.32, 0.243, 0.026, 0.08, 0.034, { tint: CAT_WHITE }); b.ball('black', 0, 0.29, 0.272, 0.016, 0.01, 0.01);
    for (const s of [-1, 1]) {
      b.cylinder('hair', s * 0.045, 0.35, 0.185, 0.032, 0.062, { sides: 4, top: 0.05, rz: s * -0.18, tint: CAT }); b.ball('gold', s * 0.036, 0.318, 0.25, 0.026, 0.023, 0.014, { tint: [0.75, 1, 0.3] }); b.ball('black', s * 0.036, 0.318, 0.2565, 0.009, 0.02, 0.006);
      for (let i = -1; i <= 1; i++) b.beam('paper', [s * 0.034, 0.276 + i * 0.006, 0.26], [s * 0.115, 0.28 + i * 0.016, 0.25], 0.0025, { tint: 1.2 });
    }
    b.beam('hair', [0, 0.24, -0.18], [0, 0.31, -0.27], 0.032, { tint: CAT }); b.beam('hair', [0, 0.305, -0.265], [0.015, 0.42, -0.29], 0.028, { tint: CAT }); b.beam('hair', [0.015, 0.415, -0.29], [0.03, 0.47, -0.25], 0.026, { tint: CAT_WHITE });
  } },
  crow: { hip: 0.1, stride: 14, body: (b) => {
    b.ball('cloth', 0, 0.14, 0, 0.11, 0.12, 0.25, { tint: CROW }); b.ball('cloth', 0, 0.22, 0.11, 0.08, 0.08, 0.09, { tint: CROW }); b.box('black', 0, 0.205, 0.18, 0.02, 0.024, 0.07); b.box('cloth', 0, 0.12, -0.17, 0.07, 0.02, 0.14, { rx: -0.15, tint: CROW });
    for (const s of [-1, 1]) b.box('black', s * 0.025, 0, 0.01, 0.01, 0.09, 0.01);
  } },
};

export class Animal {
  readonly root: TransformNode;
  readonly meshes: AbstractMesh[] = [];
  private readonly body: TransformNode;
  private readonly limbs: { node: TransformNode; phase: number }[] = [];
  private readonly wings: { node: TransformNode; side: number }[] = [];
  private readonly shape: Shape;
  private time = Math.random() * 9;
  private stride = 0;
  speed = 0;
  /** Lying or sitting down. */
  resting = false;
  flying = false;

  constructor(scene: Scene, materials: Materials, readonly kind: AnimalKind, public x: number, public y: number, public z: number, public yaw = Math.random() * 6) {
    this.shape = SHAPES[kind];
    this.root = new TransformNode(`animal:${kind}`, scene); this.body = new TransformNode(`${kind}:body`, scene); this.body.parent = this.root;
    const part = (parent: TransformNode, build: (b: MeshBatch) => void) => { const b = new MeshBatch(); build(b); this.meshes.push(...b.build(kind, scene, materials, parent, false)); };
    part(this.body, this.shape.body);
    const { legs, hip } = this.shape;
    if (legs) for (const [s, z, phase] of [[-1, legs.front, 0], [1, legs.front, Math.PI], [-1, legs.back, Math.PI], [1, legs.back, 0]] as const) {
      const node = new TransformNode(`${kind}:leg`, scene); node.parent = this.body; node.position.set(s * legs.x, hip, z);
      part(node, (b) => { b.cylinder(legs.feet ? 'hair' : 'cloth', 0, -hip, 0, legs.thick * 0.75, hip + Math.min(0.08, hip * 0.25), { sides: 7, top: 1.6, tint: legs.tint }); if (legs.feet) b.ball('hair', 0, -hip + 0.018, 0.012, legs.thick * 1.25, 0.05, legs.thick * 1.7, { tint: legs.feet }); }); this.limbs.push({ node, phase });
    }
    if (kind === 'crow') for (const side of [-1, 1]) {
      const node = new TransformNode('crow:wing', scene); node.parent = this.body; node.position.set(side * 0.04, 0.17, 0.01);
      part(node, (b) => b.box('cloth', side * 0.15, 0, -0.02, 0.3, 0.014, 0.14, { tint: CROW })); this.wings.push({ node, side });
    }
    this.meshes.forEach((m) => { m.isPickable = false; });
    if (kind === 'cat') this.root.scaling.setAll(1.25); // A big cat, so that the player can find it in a street.
    this.show();
  }

  /** Takes a step towards a point, sliding along walls. Returns the distance left. */
  walk(x: number, z: number, speed: number, dt: number, collision: CollisionWorld): number {
    const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz);
    if (d < 0.05) { this.speed = 0; return d; }
    const step = Math.min(d, speed * dt), p = collision.push(this.x + dx / d * step, this.z + dz / d * step, this.y, 0.25, 0.8);
    this.x = p.x; this.z = p.z; this.speed = speed; this.resting = false; this.turn(Math.atan2(dx, dz), dt);
    const g = collision.groundAt(this.x, this.z, this.y, 0.6); if (g > -100) this.y += (g - this.y) * Math.min(1, dt * 14);
    this.show(); return d;
  }
  turn(yaw: number, dt: number): void { this.yaw += Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw)) * Math.min(1, dt * 8); this.show(); }
  place(x: number, y: number, z: number, yaw = this.yaw): void { this.x = x; this.y = y; this.z = z; this.yaw = yaw; this.show(); }
  distanceTo(x: number, z: number): number { return Math.hypot(this.x - x, this.z - z); }
  show(): void { this.root.position.set(this.x, this.y, this.z); this.root.rotation.y = this.yaw; }

  /** Moves legs, wings and breathing. Called in every mode. */
  update(dt: number): void {
    this.time += dt; this.stride += dt * this.shape.stride * Math.min(1.6, this.speed / 2.4);
    const moving = this.speed > 0.1, swing = moving ? Math.min(0.75, 0.25 + this.speed * 0.09) : 0;
    // A cat sits up, with its hind legs folded under it. The others lie down.
    const sits = this.resting && this.kind === 'cat';
    for (const l of this.limbs) { const front = l.node.position.z > 0, want = sits ? (front ? SIT : SIT - 1.45) : this.resting ? (front ? -1.35 : 1.35) : Math.sin(this.stride + l.phase) * swing; l.node.rotation.x += (want - l.node.rotation.x) * Math.min(1, dt * 12); }
    const low = sits ? -0.035 : this.resting ? -this.shape.hip * 0.72 : moving ? Math.abs(Math.sin(this.stride)) * 0.03 : Math.sin(this.time * 2) * 0.004;
    this.body.position.y += (low - this.body.position.y) * Math.min(1, dt * 8);
    // Small birds dip to peck when they are standing still.
    const peck = !this.limbs.length && !moving && !this.flying && Math.sin(this.time * 0.9) > 0.55 ? 0.5 + Math.sin(this.time * 9) * 0.25 : 0;
    this.body.rotation.x += ((sits ? -SIT : peck) - this.body.rotation.x) * Math.min(1, dt * 10);
    for (const w of this.wings) { w.node.rotation.z = this.flying ? w.side * Math.sin(this.time * 24) * 0.9 : w.side * -1.25; w.node.scaling.x = this.flying ? 1.25 : 0.6; }
  }
  setVisible(on: boolean): void { if (this.root.isEnabled() !== on) this.root.setEnabled(on); }
  dispose(): void { this.root.dispose(); }
}
