/** The ground, grass and woodland around the village. */
import { Color3, Matrix, Mesh, Quaternion, RawTexture, Texture, Vector3, VertexData, type InstancedMesh, PBRMaterial, type Scene, type TransformNode } from '@babylonjs/core';
import { ALL_BUILDINGS, HUNTERS_CAMP, ROADS, STANDING_STONES, VILLAGE_RADIUS } from '../data/village';
import type { Atmosphere } from './Atmosphere';
import type { Box, CollisionWorld } from './CollisionWorld';
import { MAX_LIGHTS, type Materials } from './Materials';
import { MeshBatch } from './MeshBatch';
import { GROUND_SIZE, GroundPlugin, WindPlugin } from './Shaders';
import { clamp, fbm, lerp, noise, randomFrom, step01 } from './Noise';

const SIZE = GROUND_SIZE, CELLS = 200;

/** Flat where the village stands, rising into wooded hills outside it. */
export function terrainHeight(x: number, z: number): number {
  const d = Math.max(0, Math.hypot(x, z + 3) - 76);
  if (d === 0) return 0;
  return Math.min(d * d * 0.012, d * 0.42) * (0.55 + noise(x * 0.035, z * 0.035, 5) * 0.9) * (Math.abs(x) < 9 && z < 0 ? 0.25 + Math.abs(x) / 12 : 1);
}
function distanceToRoad(x: number, z: number): number {
  let best = Math.hypot(x, z) - 12.5; // The square
  for (const [x1, z1, x2, z2, w] of ROADS) {
    const dx = x2 - x1, dz = z2 - z1, t = clamp(((x - x1) * dx + (z - z1) * dz) / (dx * dx + dz * dz));
    best = Math.min(best, Math.hypot(x - x1 - dx * t, z - z1 - dz * t) - w / 2);
  }
  return best;
}
function distanceToBuilding(x: number, z: number): number {
  let best = 99;
  for (const h of ALL_BUILDINGS) {
    const sideways = h.faces % 180 !== 0, hw = (sideways ? h.depth : h.width) / 2, hd = (sideways ? h.width : h.depth) / 2;
    best = Math.min(best, Math.hypot(Math.max(0, Math.abs(x - h.x) - hw), Math.max(0, Math.abs(z - h.z) - hd)));
  }
  return best;
}

export function buildTerrain(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, parent: TransformNode): Vegetation {
  collision.terrain = terrainHeight;
  ground(scene, parent);
  return new Vegetation(scene, materials, parent, grass(scene, materials, parent), trees(scene, materials, collision, atmosphere, parent));
}

function ground(scene: Scene, parent: TransformNode): void {
  const positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [], step = SIZE / CELLS;
  for (let j = 0; j <= CELLS; j++) for (let i = 0; i <= CELLS; i++) {
    const x = i * step - SIZE / 2, z = j * step - SIZE / 2;
    positions.push(x, terrainHeight(x, z), z); uvs.push(i / CELLS, j / CELLS);
    if (i < CELLS && j < CELLS) {
      // Leave out squares that are entirely beneath a building with a staircase; its own floor covers the gap.
      const cx = x + step / 2, cz = z + step / 2, k = j * (CELLS + 1) + i;
      const cut = (Math.abs(cx + 26) < 5.8 && Math.abs(cz - 4) < 5.8) || (Math.abs(cx) < 3.8 && Math.abs(cz - 50) < 7.8);
      if (!cut) indices.push(k, k + 1, k + CELLS + 1, k + 1, k + CELLS + 2, k + CELLS + 1);
    }
  }
  VertexData.ComputeNormals(positions, indices, normals);
  const data = new VertexData(); data.positions = positions; data.normals = normals; data.uvs = uvs; data.indices = indices;
  const mesh = new Mesh('ground', scene); data.applyToMesh(mesh);

  // One painted map of the whole area says what lies where: red is road, green is ash, blue is grass (none means pine
  // needles) and the fourth channel is soot or standing water. GroundPlugin turns it into scanned surfaces.
  const N = 1024, paint = new Uint8Array(N * N * 4);
  for (let j = 0, i = 0; j < N; j++) for (let k = 0; k < N; k++, i += 4) {
    const x = (k + 0.5) / N * SIZE - SIZE / 2, z = (j + 0.5) / N * SIZE - SIZE / 2, n = fbm(x * 0.16, z * 0.16, 4, 21), out = Math.hypot(x, z);
    const road = step01(0.9, -0.9, distanceToRoad(x, z) + (n - 0.5) * 2.8), burnt = step01(4.5, 0.2, distanceToBuilding(x, z) + (n - 0.5) * 3.4);
    const cobbled = step01(11.5, 8.5, out + (n - 0.5) * 5), ash = clamp(step01(0.46, 0.66, n) * step01(80, 45, out) * 0.9 + burnt * 0.5);
    const puddle = step01(0.60, 0.70, noise(x * 0.42, z * 0.42, 23)) * step01(0.5, 1, road) * step01(75, 60, out);
    paint[i] = clamp(road * (0.78 + cobbled * 0.22)) * 255; paint[i + 1] = ash * 255; paint[i + 2] = step01(88, 66, out + (n - 0.5) * 26) * 255;
    paint[i + 3] = puddle > 0.02 ? (0.52 + puddle * 0.48) * 255 : burnt * 0.86 * 0.5 * 255;
  }
  const map = RawTexture.CreateRGBATexture(paint, N, N, scene, true, false, Texture.TRILINEAR_SAMPLINGMODE);
  const m = new PBRMaterial('ground', scene); m.metallic = 0; m.roughness = 0.95; m.maxSimultaneousLights = MAX_LIGHTS; new GroundPlugin(m, map, scene);
  mesh.material = m; mesh.receiveShadows = true; mesh.parent = parent; mesh.isPickable = false; mesh.freezeWorldMatrix();
}

export interface Tree { id: string; x: number; z: number; scale: number; box: Box; /** Its place in the list of copies, and the shapes it is made of. */ index: number; meshes: Mesh[] }

/** Trees and grass are thousands of copies of a few shapes. This changes single copies: felling a tree, or clearing grass. */
export class Vegetation {
  private readonly upright = new Map<Tree, Float32Array>();
  private readonly stumps = new Map<Tree, InstancedMesh>();
  private readonly falling = new Map<Tree, { t: number; angle: number }>();
  private readonly stump: Mesh;
  private readonly fullGrass: Float32Array;

  constructor(scene: Scene, materials: Materials, private readonly parent: TransformNode, private readonly tufts: Mesh, readonly trees: Tree[]) {
    const b = new MeshBatch(); b.cylinder('bark', 0, -0.2, 0, 0.5, 0.5, { sides: 8, top: 0.9 }); b.cylinder('wood', 0, 0.3, 0, 0.42, 0.015, { sides: 8, tint: 1.3 });
    this.stump = Mesh.MergeMeshes(b.build('stump', scene, materials, null, false), true, true, undefined, false, true)!; this.stump.isVisible = false; this.stump.isPickable = false;
    this.fullGrass = copies(tufts).slice();
  }
  isFelled(tree: Tree): boolean { return this.upright.has(tree); }

  /** Cuts a tree down, or stands it up again for a new game. `angle` is the direction it falls in. */
  setFelled(tree: Tree, felled: boolean, angle: number | null = null): void {
    if (felled === this.isFelled(tree)) return;
    tree.box.enabled = !felled;
    if (!felled) { this.write(tree, this.upright.get(tree)!); this.upright.delete(tree); this.falling.delete(tree); this.stumps.get(tree)!.dispose(); this.stumps.delete(tree); return; }
    this.upright.set(tree, copies(tree.meshes[0]).slice(tree.index * 16, tree.index * 16 + 16));
    const s = this.stump.createInstance('stump'); s.position.set(tree.x, terrainHeight(tree.x, tree.z), tree.z); s.scaling.set(tree.scale, 1, tree.scale); s.parent = this.parent; s.isPickable = false; this.stumps.set(tree, s);
    if (angle === null) this.write(tree, new Float32Array(16)); else this.falling.set(tree, { t: 0, angle });
  }
  update(dt: number): void {
    for (const [tree, f] of this.falling) {
      f.t += dt / 1.5;
      if (f.t >= 1.5) { this.falling.delete(tree); this.write(tree, new Float32Array(16)); continue; }
      // Tip slowly at first and then faster, about the foot of the trunk. Then lie still for a moment.
      const lean = Math.min(1, f.t) ** 3 * 1.5, y = terrainHeight(tree.x, tree.z);
      const tip = Matrix.Translation(-tree.x, -y, -tree.z).multiply(Matrix.RotationAxis(new Vector3(Math.cos(f.angle), 0, -Math.sin(f.angle)), lean)).multiply(Matrix.Translation(tree.x, y, tree.z));
      this.write(tree, Matrix.FromArray(this.upright.get(tree)!).multiply(tip).toArray());
    }
  }
  private write(tree: Tree, matrix: ArrayLike<number>): void { for (const m of tree.meshes) { copies(m).set(matrix, tree.index * 16); m.thinInstanceBufferUpdated('matrix'); } }

  /** Hides the grass inside these rectangles, so that it does not grow through floors. */
  clearGrass(areas: { minX: number; maxX: number; minZ: number; maxZ: number }[]): void {
    const now = copies(this.tufts); now.set(this.fullGrass);
    for (let i = 0; i < now.length; i += 16) { const x = now[i + 12], z = now[i + 14]; if (areas.some((a) => x > a.minX - 0.25 && x < a.maxX + 0.25 && z > a.minZ - 0.25 && z < a.maxZ + 0.25)) now.fill(0, i, i + 16); }
    this.tufts.thinInstanceBufferUpdated('matrix');
  }
}
/** The position, turn and size of every copy of a shape: sixteen numbers each. */
const lists = new WeakMap<Mesh, Float32Array>();
const copies = (mesh: Mesh): Float32Array => lists.get(mesh)!;
function setCopies(mesh: Mesh, list: number[]): void { const data = new Float32Array(list); lists.set(mesh, data); mesh.thinInstanceSetBuffer('matrix', data, 16, false); }

function grass(scene: Scene, materials: Materials, parent: TransformNode): Mesh {
  const m = materials.drawn('grass', 512, (c, s) => {
    const r = randomFrom(5); c.clearRect(0, 0, s, s);
    // Each blade is a thin curved leaf, dark at the root and dry at the tip.
    for (let i = 0; i < 95; i++) {
      const out = (r() + r() + r()) / 1.5 - 1, x = s * (0.5 + out * 0.3), lean = (out * 0.22 + (r() - 0.5) * 0.34) * s, h = s * (0.3 + r() * 0.66), w = s * (0.004 + r() * 0.007), t = 0.55 + r() * 0.5, g = c.createLinearGradient(0, s, 0, s - h), dry = r();
      g.addColorStop(0, `rgb(${30 * t},${30 * t},${17 * t})`); g.addColorStop(0.5, `rgb(${(74 + dry * 34) * t},${(76 + dry * 12) * t},${40 * t})`); g.addColorStop(1, `rgb(${(122 + dry * 42) * t},${(112 + dry * 22) * t},${(64 + dry * 14) * t})`);
      c.fillStyle = g; c.beginPath(); c.moveTo(x - w, s); c.quadraticCurveTo(x - w + lean * 0.12, s - h * 0.6, x + lean, s - h); c.quadraticCurveTo(x + w + lean * 0.2, s - h * 0.55, x + w, s); c.fill();
    }
  }, { cutout: true });
  new WindPlugin(m, 0.16, false);
  const tuft = new Mesh('grass', scene), positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [];
  for (let k = 0; k < 3; k++) {
    const a = k * Math.PI / 3, dx = Math.cos(a) * 0.42, dz = Math.sin(a) * 0.42, o = k * 4;
    positions.push(-dx, 0, -dz, dx, 0, dz, dx, 0.6, dz, -dx, 0.6, -dz); uvs.push(0, 0, 1, 0, 1, 1, 0, 1);
    for (let i = 0; i < 4; i++) normals.push(0, 1, 0); // Pointing up, so tufts take the same light as the ground.
    indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  const v = new VertexData(); v.positions = positions; v.normals = normals; v.uvs = uvs; v.indices = indices; v.applyToMesh(tuft);
  tuft.material = m; m.twoSidedLighting = false; m.roughness = 1; m.albedoColor = new Color3(0.72, 0.74, 0.66);
  const random = randomFrom(99), matrices: number[] = [];
  for (let i = 0; i < 34000; i++) {
    const a = random() * 6.283, r = Math.sqrt(random()) * 108, x = Math.cos(a) * r, z = Math.sin(a) * r - 3;
    if (distanceToRoad(x, z) < 0.5 + random() * 0.8 || distanceToBuilding(x, z) < 0.6 + random() * 2) continue;
    if (fbm(x * 0.09, z * 0.09, 3, 31) < 0.42 + random() * 0.12) continue; // Grow in patches.
    const s = 0.6 + random() * 0.85;
    Matrix.Compose(new Vector3(s, s * (0.7 + random() * 0.6), s), Quaternion.RotationAxis(Vector3.Up(), random() * 6), new Vector3(x, terrainHeight(x, z) - 0.05, z)).toArray(matrices, matrices.length);
  }
  setCopies(tuft, matrices);
  tuft.receiveShadows = true; tuft.parent = parent; tuft.isPickable = false; tuft.alwaysSelectAsActiveMesh = true;
  return tuft;
}

function trees(scene: Scene, materials: Materials, collision: CollisionWorld, atmosphere: Atmosphere, parent: TransformNode): Tree[] {
  const needles = materials.drawn('needles', 512, (c, s) => {
    const r = randomFrom(8); c.clearRect(0, 0, s, s); c.lineCap = 'round';
    // A drooping spruce branch: one stem with side twigs, each covered in needles.
    for (let i = 0; i < 21; i++) {
      const t = i / 21, x0 = s * 0.5, y0 = s * (1 - t * 0.95), reach = s * 0.46 * (1 - t) * (0.75 + r() * 0.4) + 4;
      for (const side of [-1, 1]) for (let k = 0; k < 40; k++) {
        const q = k / 40, x = x0 + side * reach * q, y = y0 - reach * q * 0.5, tone = 0.35 + r() * 0.65;
        c.strokeStyle = `rgb(${46 * tone + 8},${60 * tone + 10},${38 * tone + 8})`; c.lineWidth = 3;
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + side * (8 + r() * 16), y + (r() - 0.35) * 30); c.stroke();
      }
    }
    c.strokeStyle = 'rgb(38,28,20)'; c.lineWidth = 5; c.beginPath(); c.moveTo(s / 2, s); c.lineTo(s / 2, s * 0.05); c.stroke();
  }, { cutout: true });
  // Real needles shade each other. These are flat cards, so the sun and the shine are turned down instead.
  needles.roughness = 1; needles.directIntensity = 0.3; needles.specularIntensity = 0; needles.albedoColor = new Color3(0.55, 0.62, 0.55); new WindPlugin(needles, 0.3, true);

  const spruceTrunk = new MeshBatch(); spruceTrunk.cylinder('bark', 0, -0.4, 0, 0.5, 11, { sides: 7, top: 0.12 });
  const trunk = Mesh.MergeMeshes(spruceTrunk.build('spruce', scene, materials, null, false), true)!; trunk.name = 'spruce-trunk';
  const leaf = new VertexData(), positions: number[] = [], normals: number[] = [], uvs: number[] = [], indices: number[] = [], random = randomFrom(17);
  for (let tier = 0; tier < 13; tier++) {
    const t = tier / 13, y = 1.7 + t * 9.0, reach = 2.7 * (1 - t) + 0.45, count = tier > 9 ? 4 : 6;
    for (let i = 0; i < count; i++) {
      const a = i / count * 6.283 + tier * 0.9 + random() * 0.3, droop = 0.34 + random() * 0.2, w = reach * 0.5, o = positions.length / 3;
      const dx = Math.cos(a), dz = Math.sin(a), tx = -dz * w, tz = dx * w;
      positions.push(-tx, y, -tz, tx, y, tz, dx * reach + tx, y - reach * droop, dz * reach + tz, dx * reach - tx, y - reach * droop, dz * reach - tz);
      for (let k = 0; k < 4; k++) normals.push(dx * 0.18, 0.95, dz * 0.18);
      uvs.push(0, 0, 1, 0, 1, 1, 0, 1); indices.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  leaf.positions = positions; leaf.normals = normals; leaf.uvs = uvs; leaf.indices = indices;
  const foliage = new Mesh('spruce-foliage', scene); leaf.applyToMesh(foliage); foliage.material = needles; needles.twoSidedLighting = false;

  // A dead, burned tree with bare forking branches.
  const bare = new MeshBatch(), branch = (x: number, y: number, z: number, a: number, up: number, length: number, thick: number, level: number) => {
    const nx = x + Math.cos(a) * Math.cos(up) * length, ny = y + Math.sin(up) * length, nz = z + Math.sin(a) * Math.cos(up) * length;
    bare.beam('bark', [x, y, z], [nx, ny, nz], thick, { tint: 0.35 });
    if (level < 3) for (let i = 0; i < (level === 0 ? 4 : 3); i++) branch(lerp(x, nx, 0.55 + i * 0.15), lerp(y, ny, 0.55 + i * 0.15), lerp(z, nz, 0.55 + i * 0.15), a + i * 2.1 + random(), 0.35 + random() * 0.65, length * (0.42 + random() * 0.18), thick * 0.5, level + 1);
  };
  branch(0, -0.4, 0, 0.3, 1.5, 5.2, 0.38, 0);
  const dead = Mesh.MergeMeshes(bare.build('dead-tree', scene, materials, null, false), true)!; dead.name = 'dead-tree';

  const spruce: number[] = [], burnt: number[] = [], within: Tree[] = [], r = randomFrom(4);
  const place = (list: number[], x: number, z: number, s: number) => {
    Matrix.Compose(new Vector3(s, s * (0.85 + r() * 0.35), s), Quaternion.RotationYawPitchRoll(r() * 6, (r() - 0.5) * 0.08, (r() - 0.5) * 0.08), new Vector3(x, terrainHeight(x, z) - 0.1, z)).toArray(list, list.length);
    if (Math.hypot(x, z) >= VILLAGE_RADIUS + 4) return;
    const box = collision.addBox(x, z, 0.5 * s, 0.5 * s, 0, terrainHeight(x, z) - 1, terrainHeight(x, z) + 4);
    // Named by position, so that a saved game still finds the right tree if others are added later.
    within.push({ id: `tree:${x.toFixed(1)}:${z.toFixed(1)}`, x, z, scale: s, box, index: list.length / 16 - 1, meshes: list === burnt ? [dead] : [trunk, foliage] });
  };
  for (let i = 0; i < 2600; i++) {
    const a = r() * 6.283, d = 60 + Math.pow(r(), 0.7) * 74, x = Math.cos(a) * d, z = Math.sin(a) * d - 3;
    const density = step01(62, 90, d) * 0.75 + 0.06;
    if (r() > density || distanceToRoad(x, z) < 3.5 || distanceToBuilding(x, z) < 4.5) continue;
    if (Math.hypot(x - STANDING_STONES.x, z - STANDING_STONES.z) < 9 || Math.hypot(x - HUNTERS_CAMP.x, z - HUNTERS_CAMP.z) < 7) continue;
    if (Math.hypot(x - 18, z - 57) < 10) continue;
    const isBurnt = r() < step01(90, 60, d) * 0.7 + 0.08;
    place(isBurnt ? burnt : spruce, x, z, 0.7 + r() * 0.7);
  }
  for (const [x, z] of [[-19, -33], [20, -52], [-22, 22], [22, 27], [48, -8], [-36, 12], [-8, 14.5], [32, 33], [9.5, 41], [-52, 24]]) place(burnt, x, z, 0.85 + r() * 0.3);
  for (const [mesh, list] of [[trunk, spruce], [foliage, spruce], [dead, burnt]] as const) {
    setCopies(mesh, list);
    mesh.parent = parent; mesh.isPickable = false; mesh.receiveShadows = mesh !== foliage; mesh.alwaysSelectAsActiveMesh = true;
  }
  atmosphere.castShadow([trunk, foliage, dead]);
  return within;
}
