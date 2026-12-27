/**
 * Whatever grows close to the ground: grass, stubble, heather and the pale grass of the shore. Each tuft is three crossed
 * pictures of a plant, and thousands of them are copies of one shape ("thin instances"), so they cost very little to draw.
 *
 * Harrowmere has its tall grass from here as well (see Terrain.ts). Other places call grow() with a rule that says how thickly
 * something grows at each point. It is divided into squares, so that the squares behind the camera are not drawn at all.
 */
import { Color3, Matrix, Mesh, type PBRMaterial, Quaternion, Vector3, VertexData, type Scene, type TransformNode } from '@babylonjs/core';
import type { Materials } from './Materials';
import { randomFrom } from './Noise';
import { WindPlugin } from './Shaders';

export type Plant = 'grass' | 'turf' | 'stubble' | 'heather' | 'marram' | 'leaves' | 'pale';
type Rgb = [number, number, number];
interface Look {
  /** Blades in the picture, how tall they are at least and at most (1 is the whole picture), and how far they lean. */
  blades: number; low: number; high: number; lean: number; thick: number;
  /** Colours at the root, half way up and at the tip. The second of each pair is for the driest blade. */
  root: Rgb; middle: [Rgb, Rgb]; tip: [Rgb, Rgb];
  /** Small flowers along the upper half. */
  flower?: Rgb;
  /** Leaves all along each blade, from the greenest to the reddest. */
  leaf?: [Rgb, Rgb];
  tint: Rgb; /** How far the wind moves the tips, in metres. */ wind: number;
}
const LOOKS: Record<Plant, Look> = {
  grass: { blades: 95, low: 0.3, high: 0.96, lean: 0.34, thick: 0.004, root: [30, 30, 17], middle: [[74, 76, 40], [108, 88, 40]], tip: [[122, 112, 64], [164, 134, 78]], tint: [0.72, 0.74, 0.66], wind: 0.16 },
  // Shorter and greener, for land that is grazed. It is meant to grow close together.
  turf: { blades: 130, low: 0.2, high: 0.78, lean: 0.42, thick: 0.0036, root: [38, 40, 20], middle: [[78, 86, 40], [100, 94, 44]], tip: [[118, 124, 62], [150, 136, 78]], tint: [0.76, 0.8, 0.66], wind: 0.1 },
  // What is left standing after the corn has been cut: short, straight and pale.
  stubble: { blades: 42, low: 0.28, high: 0.62, lean: 0.16, thick: 0.006, root: [110, 92, 54], middle: [[164, 142, 90], [184, 158, 102]], tip: [[204, 180, 124], [220, 196, 138]], tint: [0.86, 0.84, 0.74], wind: 0.03 },
  heather: { blades: 120, low: 0.25, high: 0.9, lean: 0.5, thick: 0.004, root: [32, 24, 18], middle: [[66, 52, 38], [84, 60, 48]], tip: [[96, 74, 66], [122, 88, 84]], flower: [146, 92, 128], tint: [0.8, 0.74, 0.76], wind: 0.05 },
  // A spray of leaves on a twig, turning. Trees carry these (see Meadow.hang).
  leaves: { blades: 9, low: 0.6, high: 0.95, lean: 0.9, thick: 0.002, root: [58, 42, 26], middle: [[70, 50, 30], [78, 54, 30]], tip: [[80, 56, 32], [86, 58, 34]], leaf: [[120, 104, 44], [176, 92, 36]], tint: [0.86, 0.84, 0.76], wind: 0.07 },
  // The grass of the quiet country. Every blade is as high as every other, and there is no wind.
  pale: { blades: 170, low: 0.36, high: 0.42, lean: 0.62, thick: 0.0042, root: [150, 158, 146], middle: [[176, 184, 170], [186, 190, 178]], tip: [[204, 210, 196], [214, 216, 204]], tint: [0.8, 0.81, 0.76], wind: 0 },
  marram: { blades: 80, low: 0.4, high: 0.98, lean: 0.6, thick: 0.0032, root: [44, 44, 28], middle: [[108, 112, 76], [128, 122, 82]], tip: [[158, 156, 112], [184, 172, 124]], tint: [0.8, 0.84, 0.74], wind: 0.22 },
};

function picture(materials: Materials, kind: Plant): PBRMaterial {
  const l = LOOKS[kind], mix = (pair: [Rgb, Rgb], k: number, t: number) => `rgb(${pair[0].map((v, i) => (v + (pair[1][i] - v) * k) * t).join(',')})`;
  const fresh = !made.has(materials); if (fresh) made.set(materials, new Set()); const known = made.get(materials)!.has(kind); made.get(materials)!.add(kind);
  const m = materials.drawn(kind, 512, (c, s) => {
    const r = randomFrom(5); c.clearRect(0, 0, s, s);
    // Each blade is a thin curved leaf, dark at the root and dry at the tip.
    for (let i = 0; i < l.blades; i++) {
      const out = (r() + r() + r()) / 1.5 - 1, x = s * (0.5 + out * 0.3), lean = (out * 0.22 + (r() - 0.5) * l.lean) * s, h = s * (l.low + r() * (l.high - l.low)), w = s * (l.thick + r() * 0.007), t = 0.55 + r() * 0.5, g = c.createLinearGradient(0, s, 0, s - h), dry = r();
      g.addColorStop(0, mix([l.root, l.root], 0, t)); g.addColorStop(0.5, mix(l.middle, dry, t)); g.addColorStop(1, mix(l.tip, dry, t));
      c.fillStyle = g; c.beginPath(); c.moveTo(x - w, s); c.quadraticCurveTo(x - w + lean * 0.12, s - h * 0.6, x + lean, s - h); c.quadraticCurveTo(x + w + lean * 0.2, s - h * 0.55, x + w, s); c.fill();
      if (l.leaf) for (let k = 0; k < 15; k++) { const u = 0.22 + k * 0.055, side = k % 2 ? 1 : -1; c.fillStyle = mix(l.leaf, r(), 0.65 + r() * 0.55); c.beginPath(); c.ellipse(x + lean * u * u + side * s * 0.028, s - h * u, s * (0.026 + r() * 0.014), s * 0.014, side * (0.3 + r() * 0.7), 0, 6.3); c.fill(); }
      if (l.flower && r() < 0.6) for (let k = 0; k < 7; k++) { const u = 0.55 + k * 0.075; c.fillStyle = mix([l.flower, l.flower], 0, 0.7 + r() * 0.5); c.beginPath(); c.arc(x + lean * u * u + (r() - 0.5) * s * 0.02, s - h * u, s * 0.0085, 0, 6.3); c.fill(); }
    }
  }, { cutout: true });
  if (!known) { if (l.wind) new WindPlugin(m, l.wind, false); m.twoSidedLighting = false; m.roughness = 1; m.albedoColor = new Color3(...l.tint); }
  return m;
}
const made = new WeakMap<Materials, Set<Plant>>();

/** One tuft, half a metre across. */
export function tuftMesh(scene: Scene, materials: Materials, kind: Plant): Mesh {
  const tuft = new Mesh(kind, scene), positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3, dx = Math.cos(a) * 0.42, dz = Math.sin(a) * 0.42, o = k * 4;
    positions.push(-dx, 0, -dz, dx, 0, dz, dx, 0.6, dz, -dx, 0.6, -dz); uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let i = 0; i < 4; i++) normals.push(0, 1, 0); // Pointing up, so tufts take the same light as the ground.
    indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const v = new VertexData(); v.positions = positions; v.normals = normals; v.uvs = uvs; v.indices = indices; v.applyToMesh(tuft); tuft.material = picture(materials, kind); return tuft;
}

export interface Rect { minX: number; maxX: number; minZ: number; maxZ: number }
export interface Growing {
  kind: Plant; area: Rect; /** How many are tried for in each square metre. */ dense: number;
  /** How likely one is to grow here, from 0 to 1. */ where: (x: number, z: number) => number;
  height: (x: number, z: number) => number;
  /** Smallest and largest, where 1 is 60 cm tall, and how much taller than wide. */ size: [number, number]; tall?: number;
  seed: number;
}
/** The side of a square that is drawn or left out as a whole, in metres, and how far off a square of short plants is still drawn. Beyond that the painted ground looks the same. */
const SQUARE = 38, SEEN = 95;

/** Plants that can make way for a floor and grow back when it has gone. */
export class Meadow {
  private readonly patches: { mesh: Mesh; now: Float32Array; full: Float32Array }[] = [];
  constructor(private readonly scene: Scene, private readonly materials: Materials, private readonly parent: TransformNode) {}

  grow(g: Growing): this {
    const { minX, maxX, minZ, maxZ } = g.area, random = randomFrom(g.seed), squares = new Map<string, number[]>(), up = Vector3.Up();
    for (let n = Math.round((maxX - minX) * (maxZ - minZ) * g.dense); n > 0; n--) {
      const x = minX + random() * (maxX - minX), z = minZ + random() * (maxZ - minZ), turn = random() * 6.283, big = random(), high = random(); if (random() > g.where(x, z)) continue;
      const s = g.size[0] + big * (g.size[1] - g.size[0]), key = `${Math.floor(x / SQUARE)},${Math.floor(z / SQUARE)}`; let list = squares.get(key); if (!list) squares.set(key, list = []);
      Matrix.Compose(new Vector3(s, s * (0.7 + high * 0.6) * (g.tall ?? 1), s), Quaternion.RotationAxis(up, turn), new Vector3(x, g.height(x, z) - 0.05, z)).toArray(list, list.length);
    }
    const first = tuftMesh(this.scene, this.materials, g.kind); first.setEnabled(false); first.parent = this.parent;
    for (const list of squares.values()) {
      const mesh = first.clone(g.kind, this.parent), now = new Float32Array(list); mesh.makeGeometryUnique(); mesh.setEnabled(true); mesh.thinInstanceSetBuffer('matrix', now, 16, false); mesh.thinInstanceRefreshBoundingInfo(true);
      mesh.receiveShadows = true; mesh.isPickable = false; mesh.addLODLevel(SEEN, null); this.patches.push({ mesh, now, full: now.slice() });
    }
    first.dispose(); return this;
  }
  /** Hangs sprays of leaves on a tree, all round each of these points. */
  hang(points: readonly { x: number; y: number; z: number; size: number }[], seed: number): Mesh {
    const mesh = tuftMesh(this.scene, this.materials, 'leaves'), random = randomFrom(seed), list: number[] = [];
    for (const p of points) for (let i = 0; i < 5; i++) { const s = p.size * (0.8 + random() * 0.5); Matrix.Compose(new Vector3(s, s, s), Quaternion.RotationYawPitchRoll(random() * 6.283, (random() - 0.5) * 2.6, (random() - 0.5) * 2.6), new Vector3(p.x + (random() - 0.5) * 0.5, p.y + (random() - 0.6) * 0.4, p.z + (random() - 0.5) * 0.5)).toArray(list, list.length); }
    mesh.thinInstanceSetBuffer('matrix', new Float32Array(list), 16, true); mesh.thinInstanceRefreshBoundingInfo(true); mesh.receiveShadows = true; mesh.isPickable = false; mesh.parent = this.parent; return mesh;
  }
  /** Hides whatever grows inside these rectangles, so that it does not come up through floors. */
  clear(areas: Rect[]): void {
    for (const { mesh, now, full } of this.patches) {
      now.set(full); for (let i = 0; i < now.length; i += 16) { const x = now[i + 12], z = now[i + 14]; if (areas.some((a) => x > a.minX - 0.25 && x < a.maxX + 0.25 && z > a.minZ - 0.25 && z < a.maxZ + 0.25)) now.fill(0, i, i + 16); }
      mesh.thinInstanceBufferUpdated('matrix');
    }
  }
}
